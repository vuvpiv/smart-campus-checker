import type { Room, IntervalCheck, Decision, Booking } from '../types';
import { minutesToTimeString } from './time';

export const MAX_BOOKING_MINUTES = 120;
export const MINUTES_IN_DAY = 1440;

export function overlapsExisting(start: number, end: number, bookings: Booking[]): Booking | null {
  for (const booking of bookings) {
    // Touching endpoints are allowed, so strict inequality.
   if (start < booking.end && booking.start < end) {
      return booking;
    }
  }
  return null;
}

/**
 * AC2 feedback: say how long the request is, by how much it exceeds the
 * limit and which end time would fit. Pure string formatting — no decision logic.
 * The sentence must keep starting with "Bookings cannot exceed" because
 * explain/contract.ts maps that prefix to the TOO_LONG reason code.
 */
export function tooLongReason(start: number, end: number): string {
  const requested = end - start;
  const over = requested - MAX_BOOKING_MINUTES;
  const latestEnd = minutesToTimeString(start + MAX_BOOKING_MINUTES);
  return (
    `Bookings cannot exceed ${MAX_BOOKING_MINUTES} minutes. ` +
    `Your request ${minutesToTimeString(start)}–${minutesToTimeString(end)} is ${requested} minutes, ` +
    `${over} ${over === 1 ? 'minute' : 'minutes'} over the limit. ` +
    `Shorten it, for example end at ${latestEnd}.`
  );
}

/**
 * Core availability check implementing AC1–AC4.
 * AC5: This function is pure — it never mutates room or booking data.
 */
export function checkAvailability(
  room: Room | null,
  interval: IntervalCheck,
  currentTime: number,
): Decision {
  const { start, end } = interval;

  // Null room: no selection to check against.
  if (room === null) {
    return { status: 'unavailable', reason: 'No room selected.' };
  }

  // AC1: valid interval bounds + start after current time
  if (!(0 <= start && start < end && end <= MINUTES_IN_DAY)) {
    return {
      status: 'unavailable',
      reason: 'Invalid time interval. Start must be earlier than end, and both must be within 00:00–24:00.',
    };
  }
  if (start <= currentTime) {
    return {
      status: 'unavailable',
      reason: 'The start time must be after the current time.',
    };
  }

  // AC2: max 120 minutes
  if (end - start > MAX_BOOKING_MINUTES) {
    return {
      status: 'unavailable',
      reason: tooLongReason(start, end),
    };
  }

  // AC3: room blocked
  if (room && room.blocked) {
    return {
      status: 'unavailable',
      reason: room.blockReason ?? 'This room is currently blocked.',
    };
  }

  // AC4: overlap check (touching endpoints allowed)
  if (room) {
    
    const conflict = overlapsExisting(start, end, room.bookings);
    if (conflict) {
      return {
        status: 'unavailable',
        reason: `Overlaps an existing booking (${conflict.bookedBy}, ${conflict.purpose}, ${minutesToTimeString(conflict.start)}–${minutesToTimeString(conflict.end)}).`,
      };
    }
  }

  return { status: 'available' };
}
