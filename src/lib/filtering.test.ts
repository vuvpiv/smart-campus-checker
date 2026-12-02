import { describe, it, expect } from 'vitest';
import { filterRooms, hasCapacity, hasEquipment, usableRooms } from './filtering';
import { checkAvailability } from './availability';
import { sampleRooms } from '../sampleData';
import type { Room } from '../types';

const NOW = 540;
const ids = (rooms: Room[]) => rooms.map((r) => r.id);

describe('F1 capacity filter', () => {
  it('F1a attendees = 30 → Seminar Room B (capacity 30) is included (exact capacity)', () => {
    expect(hasCapacity(sampleRooms[1], 30)).toBe(true);
    expect(ids(filterRooms(sampleRooms, { attendees: 30, equipment: [] }))).toContain('room-102');
  });
  it('F1b attendees = 31 → Seminar Room B (capacity 30) is excluded (insufficient by one)', () => {
    expect(hasCapacity(sampleRooms[1], 31)).toBe(false);
    expect(ids(filterRooms(sampleRooms, { attendees: 31, equipment: [] }))).not.toContain('room-102');
  });
  it('F1c attendees = 1 → all four rooms pass the capacity filter', () => {
    expect(filterRooms(sampleRooms, { attendees: 1, equipment: [] })).toHaveLength(4);
  });
});

describe('F2 equipment filter (ALL required items)', () => {
  it('F2a ["projector"] → Lecture Hall A and Computer Lab C only', () => {
    expect(ids(filterRooms(sampleRooms, { attendees: 1, equipment: ['projector'] }))).toEqual(['room-101', 'room-103']);
  });
  it('F2b ["projector", "computers"] → only Computer Lab C has both', () => {
    expect(ids(filterRooms(sampleRooms, { attendees: 1, equipment: ['projector', 'computers'] }))).toEqual(['room-103']);
  });
  it('F2c a room with one of two required items does not match', () => {
    expect(hasEquipment(sampleRooms[0], ['projector', 'computers'])).toBe(false);
  });
  it('F2d empty requirement list matches every room', () => {
    expect(hasEquipment(sampleRooms[3], [])).toBe(true);
  });
});

describe('F3 blocked room cannot be reported available', () => {
  it('F3a Computer Lab C passes the filter but checkAvailability rejects it', () => {
    const lab = filterRooms(sampleRooms, { attendees: 10, equipment: ['computers'] })[0];
    expect(lab.blocked).toBe(true);
    expect(checkAvailability(lab, { start: 600, end: 660 }, NOW).status).toBe('unavailable');
  });
  it('F3b usableRooms never contains a blocked room', () => {
    expect(usableRooms(sampleRooms, { attendees: 1, equipment: [] }).every((r) => !r.blocked)).toBe(true);
  });
});

describe('F4 empty state', () => {
  it('F4a attendees = 200 → no room matches', () => {
    expect(filterRooms(sampleRooms, { attendees: 200, equipment: [] })).toEqual([]);
  });
  it('F4b ["video-conference", "computers"] → no room has both', () => {
    expect(filterRooms(sampleRooms, { attendees: 1, equipment: ['video-conference', 'computers'] })).toEqual([]);
  });
});

describe('F5 / AC5 the check uses the chosen room\'s own bookings and never mutates data', () => {
  it('F5a 10:00–11:00: Seminar Room B is busy (Dr. Patel) but Study Lounge D is free', () => {
    const [b, d] = [sampleRooms[1], sampleRooms[3]];
    expect(checkAvailability(b, { start: 600, end: 660 }, NOW).status).toBe('unavailable');
    expect(checkAvailability(d, { start: 600, end: 660 }, NOW).status).toBe('available');
  });
  it('F5b filterRooms returns a new array and leaves the catalog untouched', () => {
    const before = JSON.stringify(sampleRooms);
    const out = filterRooms(sampleRooms, { attendees: 50, equipment: ['projector'] });
    expect(out).not.toBe(sampleRooms);
    expect(JSON.stringify(sampleRooms)).toBe(before);
  });
});
