import type { Decision } from '../../types';

/**
 * Feature contract for "Explain availability".
 * The deterministic checker (checkAvailability) is the only source of truth.
 * The LLM adapter receives this structured request and may ONLY paraphrase it.
 */

export const REASON_CODES = [
  'AVAILABLE',
  'NO_ROOM',
  'INVALID_INTERVAL',
  'PAST_START',
  'TOO_LONG',
  'ROOM_BLOCKED',
  'OVERLAP',
  'UNKNOWN',
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export interface ExplainRequest {
  roomLabel: string;      // e.g. "Lecture Hall A" — max 80 chars
  startTime: string;      // "HH:MM"
  endTime: string;        // "HH:MM"
  isAvailable: boolean;   // copied from Decision.status
  reasonCode: ReasonCode; // derived from Decision, never from the model
  reasonText?: string;    // the deterministic reason sentence, max 200 chars
}

export interface ExplainResponse {
  explanation: string;    // <= 2 sentences, <= 280 chars, plain text
  source: 'mock' | 'llm' | 'fallback';
}

export const LIMITS = {
  roomLabel: 80,
  reasonText: 200,
  explanation: 280,
  maxSentences: 2,
  timeoutMs: 3000,
} as const;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** AC3: empty, malformed or overly long input is rejected. Returns an error string or null. */
export function validateRequest(req: unknown): string | null {
  if (!req || typeof req !== 'object') return 'Request must be an object.';
  const r = req as Record<string, unknown>;
  if (typeof r.roomLabel !== 'string' || r.roomLabel.trim() === '') return 'roomLabel is required.';
  if (r.roomLabel.length > LIMITS.roomLabel) return `roomLabel exceeds ${LIMITS.roomLabel} characters.`;
  if (typeof r.startTime !== 'string' || !HHMM.test(r.startTime)) return 'startTime must be HH:MM.';
  if (typeof r.endTime !== 'string' || !HHMM.test(r.endTime)) return 'endTime must be HH:MM.';
  if (typeof r.isAvailable !== 'boolean') return 'isAvailable must be boolean.';
  if (!REASON_CODES.includes(r.reasonCode as ReasonCode)) return 'reasonCode is not recognised.';
  if (r.reasonText !== undefined) {
    if (typeof r.reasonText !== 'string') return 'reasonText must be a string.';
    if (r.reasonText.length > LIMITS.reasonText) return `reasonText exceeds ${LIMITS.reasonText} characters.`;
  }
  // Consistency guard: the two flags must agree.
  if (r.isAvailable !== (r.reasonCode === 'AVAILABLE')) return 'isAvailable and reasonCode disagree.';
  return null;
}

/** Output validation: length, sentence count, printable text only, no markdown/HTML. */
export function validateExplanation(text: unknown): string | null {
  if (typeof text !== 'string') return 'explanation must be a string.';
  const t = text.trim();
  if (t === '') return 'explanation is empty.';
  if (t.length > LIMITS.explanation) return `explanation exceeds ${LIMITS.explanation} characters.`;
  if (/[<>{}]/.test(t)) return 'explanation contains markup.';
  const sentences = t.split(/[.!?]+\s*/).filter((s) => s.trim() !== '');
  if (sentences.length > LIMITS.maxSentences) return `explanation has more than ${LIMITS.maxSentences} sentences.`;
  return null;
}

/**
 * Map the deterministic Decision to a reason code without touching checkAvailability.
 * Relies only on the reason sentences that already exist in src/lib/availability.ts.
 */
export function reasonCodeFromDecision(decision: Decision): ReasonCode {
  if (decision.status === 'available') return 'AVAILABLE';
  const r = decision.reason;
  if (r.startsWith('No room selected')) return 'NO_ROOM';
  if (r.startsWith('The start time must be after the current time')) return 'PAST_START';
  if (r.startsWith('Bookings cannot exceed')) return 'TOO_LONG';
  if (r.startsWith('Overlaps an existing booking')) return 'OVERLAP';
  if (r.startsWith('Invalid time interval')) return 'INVALID_INTERVAL';
  if (r.startsWith('This room is currently blocked') || r.startsWith('Under maintenance')) return 'ROOM_BLOCKED';
  // F4 fix: an unrecognised reason must surface, never masquerade as another code.
  return 'UNKNOWN';
}
