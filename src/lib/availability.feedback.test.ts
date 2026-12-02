/**
 * Regression tests for Issue #2 — feedback for a 121-minute request (Issue #1).
 * Boundary durations 0 / 120 / 121, plus a re-check that the booking
 * decisions (overlap, blocked room, adjacent intervals) and the fictional
 * data are unchanged by the message improvement.
 */
import { describe, it, expect } from 'vitest';
import { checkAvailability, MAX_BOOKING_MINUTES, tooLongReason } from './availability';
import { sampleRooms } from '../sampleData';
import type { Room, Decision } from '../types';

const NOW = 540; // 09:00
const freeRoom = (): Room => ({ ...sampleRooms[0], bookings: [] });
const reasonOf = (d: Decision): string => (d.status === 'unavailable' ? d.reason : '');

describe('Issue #2 — duration boundaries', () => {
  it('R1 duration 0 (720–720) → unavailable, invalid interval message', () => {
    const d = checkAvailability(freeRoom(), { start: 720, end: 720 }, NOW);
    expect(d.status).toBe('unavailable');
    expect(reasonOf(d)).toMatch(/Invalid time interval/);
  });

  it('R2 duration 120 (720–840) → available (limit is inclusive)', () => {
    expect(checkAvailability(freeRoom(), { start: 720, end: 840 }, NOW).status).toBe('available');
  });

  it('R3 duration 121 (720–841) → unavailable with actionable message', () => {
    const d = checkAvailability(freeRoom(), { start: 720, end: 841 }, NOW);
    expect(d.status).toBe('unavailable');
    expect(reasonOf(d)).toBe(
      'Bookings cannot exceed 120 minutes. Your request 12:00–14:01 is 121 minutes, ' +
        '1 minute over the limit. Shorten it, for example end at 14:00.',
    );
  });

  it('R4 duration 180 → plural "minutes over" and correct suggested end', () => {
    const d = checkAvailability(freeRoom(), { start: 600, end: 780 }, NOW);
    expect(reasonOf(d)).toContain('180 minutes, 60 minutes over the limit');
    expect(reasonOf(d)).toContain('end at 12:00');
  });

  it('R5 message keeps the "Bookings cannot exceed" prefix used by the explain contract', () => {
    expect(tooLongReason(720, 841).startsWith(`Bookings cannot exceed ${MAX_BOOKING_MINUTES} minutes.`)).toBe(true);
  });
});

describe('Issue #2 — booking decisions unchanged', () => {
  const hallA = sampleRooms[0]; // bookings 09:00–10:00, 12:00–13:00, 15:00–16:00

  it('R6 overlap 11:30–12:30 with Physics Lab → unavailable (AC4)', () => {
    const d = checkAvailability(hallA, { start: 690, end: 750 }, NOW);
    expect(d.status).toBe('unavailable');
    expect(reasonOf(d)).toMatch(/Overlaps an existing booking/);
  });

  it('R7 blocked room → unavailable (AC3)', () => {
    const blocked: Room = { ...freeRoom(), blocked: true, blockReason: 'Maintenance' };
    expect(checkAvailability(blocked, { start: 720, end: 780 }, NOW)).toEqual({ status: 'unavailable', reason: 'Maintenance' });
  });

  it('R8 adjacent interval 13:00–14:00 (touches 12:00–13:00) → available (AC4)', () => {
    expect(checkAvailability(hallA, { start: 780, end: 840 }, NOW).status).toBe('available');
  });

  it('R9 existing bookings and sample data are not mutated (AC5)', () => {
    const before = JSON.stringify(sampleRooms);
    checkAvailability(hallA, { start: 720, end: 841 }, NOW);
    checkAvailability(hallA, { start: 690, end: 750 }, NOW);
    expect(JSON.stringify(sampleRooms)).toBe(before);
    expect(hallA.bookings).toHaveLength(3);
  });
});
