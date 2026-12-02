import type { Room, RoomRequirements } from '../types';

/** F1: capacity must be >= requested attendees. */
export function hasCapacity(room: Room, attendees: number): boolean {
  return room.capacity >= attendees;
}

/** F2: the room must contain ALL required equipment items. */
export function hasEquipment(room: Room, required: readonly string[]): boolean {
  return required.every((item) => room.equipment.includes(item as Room['equipment'][number]));
}

/**
 * Pure catalog filter implementing F1 + F2.
 * Blocked rooms are kept in the list (marked in the UI) so the user can see why
 * a familiar room is unusable; F3 is enforced by checkAvailability (AC3).
 * Never mutates `rooms`; returns a new array in the original order.
 */
export function filterRooms(rooms: readonly Room[], req: RoomRequirements): Room[] {
  return rooms.filter((room) => hasCapacity(room, req.attendees) && hasEquipment(room, req.equipment));
}

/** Rooms that pass the filter AND are not blocked (F3) — the ones that can ever be available. */
export function usableRooms(rooms: readonly Room[], req: RoomRequirements): Room[] {
  return filterRooms(rooms, req).filter((room) => !room.blocked);
}
