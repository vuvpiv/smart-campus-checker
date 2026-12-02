import { MapPin, Users, AlertTriangle, Ban, Wrench } from 'lucide-react';
import type { Room } from '../types';
import { EQUIPMENT_LABELS } from '../types';
import { minutesToTimeString } from '../lib/time';

/** Right-hand panel: room metadata, equipment and today's bookings. Presentation only. */
export function RoomDetails({ room }: { room: Room | null }) {
  if (!room) {
    return <p className="text-sm text-slate-400">No room selected. Adjust the requirements to see matching rooms.</p>;
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 className="text-base font-semibold">{room.name}</h2>
        {room.blocked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1">
            <Ban className="w-3 h-3" /> Blocked
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 mb-3">
        <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {room.building}</span>
        <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {room.capacity} seats</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 mb-5" aria-label="Equipment">
        <Wrench className="w-3.5 h-3.5 text-slate-400" />
        {room.equipment.map((item) => (
          <span key={item} className="rounded-full bg-slate-100 text-slate-700 text-xs px-2 py-0.5">
            {EQUIPMENT_LABELS[item]}
          </span>
        ))}
      </div>

      {room.blocked && room.blockReason && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800 mb-5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{room.blockReason}</span>
        </div>
      )}

      <h3 className="text-sm font-semibold text-slate-700 mb-2">Today's bookings</h3>
      {room.bookings.length === 0 ? (
        <p className="text-sm text-slate-400">No existing bookings for this room.</p>
      ) : (
        <ul className="space-y-2">
          {room.bookings.map((b) => (
            <li key={b.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <div>
                <span className="font-medium text-slate-800">{b.bookedBy}</span>
                <span className="text-slate-500"> — {b.purpose}</span>
              </div>
              <span className="text-slate-600 tabular-nums">
                {minutesToTimeString(b.start)}–{minutesToTimeString(b.end)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
