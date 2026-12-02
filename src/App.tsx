import { useEffect, useMemo, useState } from 'react';
import { Clock, CalendarClock, SearchX } from 'lucide-react';
import { sampleRooms } from './sampleData';
import { checkAvailability } from './lib/availability';
import { filterRooms } from './lib/filtering';
import { timeStringToMinutes, minutesToTimeString, parseInterval } from './lib/time';
import type { Room, Decision, RoomRequirements } from './types';
import { RequirementsForm } from './components/RequirementsForm';
import { TimeField } from './components/TimeField';
import { DecisionPanel } from './components/DecisionPanel';
import { RoomDetails } from './components/RoomDetails';
import { ExplainPanel } from './components/ExplainPanel';

/** Fixed "current campus time" default (09:00) so results are reproducible. */
const DEFAULT_NOW = 540;

const INVALID_TIME_DECISION: Decision = {
  status: 'unavailable',
  reason: 'Please enter valid times in HH:MM format.',
};

function App() {
  const [rooms] = useState<Room[]>(sampleRooms);
  const [requirements, setRequirements] = useState<RoomRequirements>({ attendees: 1, equipment: [] });
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id ?? '');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [currentTime, setCurrentTime] = useState(DEFAULT_NOW);
  const [decision, setDecision] = useState<Decision | null>(null);

  // F1 + F2: only rooms satisfying the requirements are offered.
  const matchingRooms = useMemo(() => filterRooms(rooms, requirements), [rooms, requirements]);

  // F5: if the selected room drops out of the filtered list, move the selection and clear the result.
  useEffect(() => {
    if (!matchingRooms.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(matchingRooms[0]?.id ?? '');
      setDecision(null);
    }
  }, [matchingRooms, selectedRoomId]);

  const selectedRoom = useMemo(
    () => matchingRooms.find((r) => r.id === selectedRoomId) ?? null,
    [matchingRooms, selectedRoomId],
  );

  /** Any input change invalidates the previous result (F5 / AC6). */
  function update<T>(setter: (v: T) => void) {
    return (v: T) => { setter(v); setDecision(null); };
  }

  function handleCheck() {
    const interval = parseInterval(startTime, endTime);
    if (!interval) { setDecision(INVALID_TIME_DECISION); return; }
    // F3 + AC1–AC5: the decision uses the chosen room's own bookings only.
    setDecision(checkAvailability(selectedRoom, interval, currentTime));
  }

  function handleReset() {
    setStartTime('');
    setEndTime('');
    setDecision(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">Smart Campus Room Availability</h1>
            <p className="text-xs sm:text-sm text-slate-500">Find a room that fits your needs and check whether it is free.</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <h2 className="text-base font-semibold mb-4">Booking Request</h2>

          <RequirementsForm value={requirements} onChange={update(setRequirements)} />

          <label htmlFor="room" className="block text-sm font-medium text-slate-700 mb-1">
            Room <span className="text-slate-400 font-normal">({matchingRooms.length} of {rooms.length} match)</span>
          </label>
          {matchingRooms.length === 0 ? (
            // F4: clear empty state.
            <div role="status" className="flex items-start gap-2 rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-sm text-slate-600 mb-4">
              <SearchX className="w-4 h-4 shrink-0 mt-0.5" />
              <span>No rooms match the selected requirements. Reduce the number of attendees or remove an equipment filter.</span>
            </div>
          ) : (
            <select
              id="room"
              value={selectedRoomId}
              onChange={(e) => update(setSelectedRoomId)(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 mb-4"
            >
              {matchingRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.building} · {r.capacity} seats{r.blocked ? ' (Blocked)' : ''}
                </option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-3 mb-4">
            <TimeField id="start" label="Start time" value={startTime} onChange={update(setStartTime)} />
            <TimeField id="end" label="End time" value={endTime} onChange={update(setEndTime)} />
          </div>

          <div className="mb-5 flex items-end gap-3">
            <div className="flex-1">
              <TimeField
                id="now"
                label="Current campus time"
                value={minutesToTimeString(currentTime)}
                icon={<Clock className="w-4 h-4 text-slate-400" />}
                onChange={(v) => { const m = timeStringToMinutes(v); if (m !== null) update(setCurrentTime)(m); }}
              />
            </div>
            <span className="text-xs text-slate-500 shrink-0 max-w-[10rem] pb-2">Used to enforce same-day, future-only start.</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleCheck}
              disabled={!selectedRoom}
              className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
            >
              Check Availability
            </button>
            <button
              onClick={handleReset}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
            >
              Reset
            </button>
          </div>

          <DecisionPanel decision={decision} />
          {decision && selectedRoom && (
            <ExplainPanel
              decision={decision}
              roomLabel={selectedRoom.name}
              startTime={startTime}
              endTime={endTime}
            />
          )}

          <p className="mt-4 text-xs text-slate-400">
            This tool only checks availability — existing bookings are never modified.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <RoomDetails room={selectedRoom} />
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-4 sm:px-6 py-6 text-xs text-slate-400">
        Fictional sample data — Smart Campus demo. No real bookings are created or modified.
      </footer>
    </div>
  );
}

export default App;
