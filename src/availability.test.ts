import { describe, it, expect } from 'vitest';
import { checkAvailability, overlapsExisting } from './lib/availability';
import type { Room, Booking } from './types';

// Default fixture from Practice #07: now = 540, blocked = false, bookings = [{600, 660}]
const NOW = 540;

function freshBookings(): Booking[] {
  return [{ id: 'b1', start: 600, end: 660, bookedBy: 'Alice', purpose: 'Lecture' }] as Booking[];
}

function freshRoom(overrides: Partial<Room> = {}): Room {
  return { id: 'r1', name: 'Room 101', blocked: false, bookings: freshBookings(), ...overrides } as Room;
}

function decide(start: number, end: number, room: Room = freshRoom()) {
  return checkAvailability(room, { start, end }, NOW).status;
}

describe('AC1 interval validity', () => {
  it('T02 540–570 (starts now) → unavailable', () => expect(decide(540, 570)).toBe('unavailable'));
  it('T03 720–720 (zero duration) → unavailable', () => expect(decide(720, 720)).toBe('unavailable'));
  it('T04 750–720 (reversed) → unavailable', () => expect(decide(750, 720)).toBe('unavailable'));
  it('T05 1380–1441 (past day end) → unavailable', () => expect(decide(1380, 1441)).toBe('unavailable'));
});

describe('AC2 maximum duration', () => {
  it('T06 720–840 (120 minutes) → available', () => expect(decide(720, 840)).toBe('available'));
  it('T07 720–841 (121 minutes) → unavailable', () => expect(decide(720, 841)).toBe('unavailable'));
});

describe('AC3 blocked room', () => {
  it('T13 660–720, blocked = true → unavailable', () => {
    expect(decide(660, 720, freshRoom({ blocked: true } as Partial<Room>))).toBe('unavailable');
  });
});

describe('AC4 overlaps', () => {
  it('T01 660–720 (touching after) → available', () => expect(decide(660, 720)).toBe('available'));
  it('T08 570–600 (touching before) → available', () => expect(decide(570, 600)).toBe('available'));
  it('T09 630–690 (partial overlap) → unavailable', () => expect(decide(630, 690)).toBe('unavailable'));
  it('T10 570–690 (contains booking) → unavailable', () => expect(decide(570, 690)).toBe('unavailable'));
  it('T11 615–645 (inside booking) → unavailable', () => expect(decide(615, 645)).toBe('unavailable'));
  it('T12 600–660 (identical interval) → unavailable', () => expect(decide(600, 660)).toBe('unavailable'));
  it('T14 630–690, bookings = [] → available', () => {
    expect(decide(630, 690, freshRoom({ bookings: [] }))).toBe('available');
  });
});

describe('AC5 data preservation', () => {
  it('T15 checkAvailability does not mutate bookings', () => {
    // Несколько броней в неотсортированном порядке — иначе sort() ничего не меняет
    const bookings = [
      { id: 'b1', start: 600, end: 660, bookedBy: 'Alice', purpose: 'Lecture' },
      { id: 'b2', start: 900, end: 960, bookedBy: 'Bob',   purpose: 'Seminar' },
      { id: 'b3', start: 700, end: 760, bookedBy: 'Carol', purpose: 'Meeting' },
    ] as Booking[];
    const room = freshRoom({ bookings });
    const before = JSON.stringify(room.bookings);

    checkAvailability(room, { start: 660, end: 700 }, NOW);
    checkAvailability(room, { start: 800, end: 860 }, NOW);

    expect(JSON.stringify(room.bookings)).toBe(before);
    expect(room.bookings).toBe(bookings); // та же ссылка, массив не подменён
  });
});

describe('Own justified cases', () => {
  it('T16 overlapsExisting returns null for touching endpoints (AC4, unit level)', () => {
    expect(overlapsExisting(660, 720, freshBookings())).toBeNull();
  });
  it('T17 541–600 (one minute after now) → available (AC1 boundary)', () => {
    expect(decide(541, 600)).toBe('available');
  });
  it('T18 null room → unavailable with "No room selected." (Finding 1 / M1)', () => {
    const d = checkAvailability(null, { start: 600, end: 660 }, NOW);
    expect(d).toEqual({ status: 'unavailable', reason: 'No room selected.' });
  });
});