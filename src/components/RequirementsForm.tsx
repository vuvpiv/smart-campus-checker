import { useState } from 'react';
import { Users } from 'lucide-react';
import { EQUIPMENT, EQUIPMENT_LABELS, type Equipment, type RoomRequirements } from '../types';

interface Props {
  value: RoomRequirements;
  onChange: (next: RoomRequirements) => void;
}

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500';

/** F1 + F2 inputs: attendees and required equipment. Presentation only. */
export function RequirementsForm({ value, onChange }: Props) {
  // Raw text so the user can clear the field and type a new number (e.g. "200").
  const [attendeesText, setAttendeesText] = useState(String(value.attendees));

  function changeAttendees(text: string) {
    setAttendeesText(text);
    const n = Number(text);
    if (text.trim() !== '' && Number.isInteger(n) && n >= 1) onChange({ ...value, attendees: n });
  }

  function toggle(item: Equipment) {
    const next = value.equipment.includes(item)
      ? value.equipment.filter((e) => e !== item)
      : [...value.equipment, item];
    onChange({ ...value, equipment: next });
  }

  return (
    <fieldset className="mb-4">
      <legend className="text-sm font-semibold text-slate-700 mb-2">Requirements</legend>

      <label htmlFor="attendees" className="block text-sm font-medium text-slate-700 mb-1">Attendees</label>
      <div className="relative mb-3">
        <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="attendees"
          type="number"
          min={1}
          value={attendeesText}
          onChange={(e) => changeAttendees(e.target.value)}
          onBlur={() => { if (attendeesText.trim() === '' || Number(attendeesText) < 1) changeAttendees('1'); }}
          className={`${inputClass} pl-9`}
        />
      </div>

      <p className="text-sm font-medium text-slate-700 mb-1">Required equipment</p>
      <div className="flex flex-wrap gap-2">
        {EQUIPMENT.map((item) => {
          const checked = value.equipment.includes(item);
          return (
            <label
              key={item}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs cursor-pointer select-none ${
                checked ? 'bg-sky-50 border-sky-400 text-sky-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <input type="checkbox" className="accent-sky-600" checked={checked} onChange={() => toggle(item)} />
              {EQUIPMENT_LABELS[item]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
