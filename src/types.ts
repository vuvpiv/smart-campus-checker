export interface Booking {
  id: string;
  start: number; // minutes from midnight
  end: number; // minutes from midnight
  bookedBy: string;
  purpose: string;
}

/** Fixed equipment catalog. Fictional, no backend. */
export const EQUIPMENT = ['projector', 'whiteboard', 'video-conference', 'computers', 'audio-system'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  projector: 'Projector',
  whiteboard: 'Whiteboard',
  'video-conference': 'Video conference',
  computers: 'Computers',
  'audio-system': 'Audio system',
};

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  equipment: Equipment[];
  blocked: boolean;
  blockReason?: string;
  bookings: Booking[];
}

export interface IntervalCheck {
  start: number;
  end: number;
}

/** What the user asks for when filtering the catalog (F1, F2). */
export interface RoomRequirements {
  attendees: number;
  equipment: Equipment[];
}

export type Decision =
  | { status: 'available' }
  | { status: 'unavailable'; reason: string };
