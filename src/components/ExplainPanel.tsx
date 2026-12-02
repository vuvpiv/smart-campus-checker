import { useEffect, useRef, useState } from 'react';
import { Sparkles, Loader2, Info } from 'lucide-react';
import type { Decision } from '../types';
import { reasonCodeFromDecision, type ExplainRequest, type ExplainResponse } from '../lib/explain/contract';
import { explainAvailability, createMockAdapter, type ExplainAdapter } from '../lib/explain/adapter';

interface Props {
  decision: Decision;
  roomLabel: string;
  startTime: string;
  endTime: string;
  adapter?: ExplainAdapter;
}

const defaultAdapter = createMockAdapter({ delayMs: 400 });

/**
 * Optional "Explain availability" feature. Presentation + orchestration only:
 * the Decision shown above this panel is never modified here (AC1, AC5).
 */
export function ExplainPanel({ decision, roomLabel, startTime, endTime, adapter = defaultAdapter }: Props) {
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [result, setResult] = useState<(ExplainResponse & { error?: string }) | null>(null);
  const requestId = useRef(0);

  // Any change of the decision or inputs invalidates a previous explanation.
  useEffect(() => { setState('idle'); setResult(null); }, [decision, roomLabel, startTime, endTime]);

  async function handleExplain() {
    const id = ++requestId.current;
    setState('loading');
    const req: ExplainRequest = {
      roomLabel,
      startTime,
      endTime,
      isAvailable: decision.status === 'available',
      reasonCode: reasonCodeFromDecision(decision),
      reasonText: decision.status === 'unavailable' ? decision.reason.slice(0, 200) : undefined,
    };
    const res = await explainAvailability(req, adapter);
    if (id !== requestId.current) return; // stale response
    setResult(res);
    setState('done');
  }

  return (
    <div className="mt-3">
      {state !== 'done' && (
        <button
          type="button"
          onClick={handleExplain}
          disabled={state === 'loading'}
          className="inline-flex items-center gap-2 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-sm font-medium text-violet-800 hover:bg-violet-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-violet-400"
        >
          {state === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {state === 'loading' ? 'Generating explanation…' : 'Explain availability'}
        </button>
      )}

      {state === 'done' && result && (
        <aside
          role="note"
          aria-label="AI-generated explanation"
          className="rounded-xl border border-dashed border-violet-300 bg-violet-50/60 p-3 text-sm text-violet-900"
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-700 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            {result.source === 'fallback' ? 'Rule-based explanation (AI unavailable)' : `AI-generated explanation (${result.source === 'mock' ? 'mock adapter' : 'model'})`}
          </p>
          <p>{result.explanation}</p>
          <p className="mt-2 flex items-start gap-1 text-xs text-violet-700">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>This text only explains the result above. The confirmed status is decided by the booking rules, not by the AI.</span>
          </p>
          {result.error && (
            <p className="mt-1 text-xs text-amber-700" data-testid="explain-error">{result.error}</p>
          )}
        </aside>
      )}
    </div>
  );
}
