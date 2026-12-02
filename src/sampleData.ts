import type { Room } from './types';

/** Fictional catalog — four rooms, each with its own bookings. */
export const sampleRooms: Room[] = [
  {
    id: 'room-101',
    name: 'Lecture Hall A',
    building: 'Engineering Block',
    capacity: 120,
    equipment: ['projector', 'audio-system', 'whiteboard'],
    blocked: false,
    bookings: [
      { id: 'b1', start: 540, end: 600, bookedBy: 'Prof. Chen', purpose: 'Calculus 201' },
      { id: 'b2', start: 720, end: 780, bookedBy: 'Prof. Hayes', purpose: 'Physics Lab' },
      { id: 'b3', start: 900, end: 960, bookedBy: 'Prof. Okafor', purpose: 'Seminar' },
    ],
  },
  {
    id: 'room-102',
    name: 'Seminar Room B',
    building: 'Humanities Wing',
    capacity: 30,
    equipment: ['whiteboard', 'video-conference'],
    blocked: false,
    bookings: [
      { id: 'b4', start: 600, end: 660, bookedBy: 'Dr. Patel', purpose: 'Literature Review' },
    ],
  },
  {
    id: 'room-103',
    name: 'Computer Lab C',
    building: 'IT Center',
    capacity: 40,
    equipment: ['computers', 'projector', 'whiteboard'],
    blocked: true,
    blockReason: 'Under maintenance — HVAC repair scheduled.',
    bookings: [],
  },
  {
    id: 'room-104',
    name: 'Study Lounge D',
    building: 'Library Annex',
    capacity: 16,
    equipment: ['whiteboard'],
    blocked: false,
    bookings: [
      { id: 'b5', start: 480, end: 540, bookedBy: 'Study Group', purpose: 'Group Project' },
      { id: 'b6', start: 840, end: 900, bookedBy: 'Book Club', purpose: 'Weekly Meeting' },
    ],
  },
];
