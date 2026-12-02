import { CheckCircle2, XCircle } from 'lucide-react';
import type { Decision } from '../types';
import { MAX_BOOKING_MINUTES } from '../lib/availability';

/** Color-coded result of checkAvailability (AC6). Presentation only. */
export function DecisionPanel({ decision }: { decision: Decision | null }) {
  if (!decision) return null;
  const ok = decision.status === 'available';

  return (
    <div
      role="status"
      className={`mt-5 rounded-xl border p-4 flex items-start gap-3 transition-all ${
        ok ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
      }`}
    >
      {ok ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
      ) : (
        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      )}
      <div>
        <p className={`text-sm font-semibold ${ok ? 'text-emerald-800' : 'text-rose-800'}`}>
          {ok ? 'Available' : 'Unavailable'}
        </p>
        {decision.status === 'unavailable' ? (
          <p className="text-sm text-rose-700 mt-0.5">{decision.reason}</p>
        ) : (
          <p className="text-sm text-emerald-700 mt-0.5">
            No conflicts detected. This room is free for the requested interval (max {MAX_BOOKING_MINUTES} min).
          </p>
        )}
      </div>
    </div>
  );
}
