import { describe, it, expect } from 'vitest';
import { checkAvailability } from '../availability';
import { sampleRooms } from '../../sampleData';
import { reasonCodeFromDecision, validateRequest, validateExplanation, LIMITS, type ExplainRequest } from './contract';
import { createMockAdapter, explainAvailability, fallbackExplanation } from './adapter';

const NOW = 540;
const hallA = sampleRooms[0]; // bookings 09:00–10:00, 12:00–13:00, 15:00–16:00
const labC = sampleRooms[2]; // blocked

function requestFor(room: typeof hallA | null, start: number, end: number): ExplainRequest {
  const decision = checkAvailability(room, { start, end }, NOW);
  const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return {
    roomLabel: room?.name ?? 'No room',
    startTime: hh(start), endTime: hh(end),
    isAvailable: decision.status === 'available',
    reasonCode: reasonCodeFromDecision(decision),
    reasonText: decision.status === 'unavailable' ? decision.reason : undefined,
  };
}

describe('E1–E5 normal cases: explanation agrees with the deterministic result (AC1, AC2)', () => {
  it('E1 available 10:00–11:00 → AVAILABLE, explanation mentions the room and is ≤ 2 sentences', async () => {
    const req = requestFor(hallA, 600, 660);
    expect(req.reasonCode).toBe('AVAILABLE');
    const res = await explainAvailability(req, createMockAdapter());
    expect(res.source).toBe('mock');
    expect(res.explanation).toContain('Lecture Hall A');
    expect(validateExplanation(res.explanation)).toBeNull();
    expect(res.error).toBeUndefined();
  });
  it('E2 overlap 09:30–10:30 → OVERLAP, explanation says it cannot be booked', async () => {
    const req = requestFor(hallA, 570, 630);
    expect(req.reasonCode).toBe('OVERLAP');
    const res = await explainAvailability(req, createMockAdapter());
    expect(res.explanation).toMatch(/overlaps/i);
    expect(res.explanation).not.toMatch(/is free/i);
  });
  it('E3 blocked room → ROOM_BLOCKED', async () => {
    const req = requestFor(labC, 600, 660);
    expect(req.reasonCode).toBe('ROOM_BLOCKED');
    const res = await explainAvailability(req, createMockAdapter());
    expect(res.explanation).toMatch(/blocked/i);
  });
  it('E4 invalid time (end before start) → INVALID_INTERVAL', async () => {
    const req = requestFor(hallA, 720, 660);
    expect(req.reasonCode).toBe('INVALID_INTERVAL');
    const res = await explainAvailability(req, createMockAdapter());
    expect(res.explanation).toMatch(/not valid/i);
  });
  it('E5 past time (start = now) → PAST_START', async () => {
    const req = requestFor(hallA, 540, 600);
    expect(req.reasonCode).toBe('PAST_START');
    const res = await explainAvailability(req, createMockAdapter());
    expect(res.explanation).toMatch(/current campus time/i);
  });
  it('E5b 121 minutes → TOO_LONG; null room → NO_ROOM', () => {
    expect(requestFor(hallA, 720, 841).reasonCode).toBe('TOO_LONG');
    expect(requestFor(null, 600, 660).reasonCode).toBe('NO_ROOM');
  });
});

describe('E6–E9 failure cases: safe fallback, no exception (AC3, AC4)', () => {
  it('E6 empty / malformed input is rejected before any adapter call', async () => {
    let called = false;
    const spy = { explain: async () => { called = true; return { explanation: 'x', source: 'mock' as const }; } };
    const res = await explainAvailability({ ...requestFor(hallA, 600, 660), roomLabel: '' }, spy);
    expect(called).toBe(false);
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/Rejected input: roomLabel/);
    expect(validateRequest({ ...requestFor(hallA, 600, 660), startTime: '25:00' })).toMatch(/HH:MM/);
    expect(validateRequest(null)).not.toBeNull();
  });
  it('E7 overly long input (roomLabel > 80 chars) is rejected', async () => {
    const res = await explainAvailability({ ...requestFor(hallA, 600, 660), roomLabel: 'A'.repeat(LIMITS.roomLabel + 1) }, createMockAdapter());
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/exceeds 80/);
  });
  it('E8 timeout → deterministic fallback with the real reason', async () => {
    const req = requestFor(hallA, 570, 630);
    const res = await explainAvailability(req, createMockAdapter({ delayMs: 500 }), 50);
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/Timed out after 50 ms/);
    expect(res.explanation).toContain('cannot be booked');
    expect(res.explanation).toContain('Overlaps an existing booking');
  });
  it('E9 simulated API error → fallback, no throw', async () => {
    const res = await explainAvailability(requestFor(hallA, 600, 660), createMockAdapter({ failWith: 'error' }));
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/Provider failure: Simulated provider error/);
    expect(res.explanation).toContain('is free');
  });
});

describe('E10–E12 output validation: model text is untrusted (AC2, AC5)', () => {
  it('E10 markup / braces in model output is rejected', async () => {
    const res = await explainAvailability(requestFor(hallA, 600, 660), createMockAdapter({ failWith: 'malformed' }));
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/contains markup/);
  });
  it('E11 output longer than 280 chars is rejected', async () => {
    const res = await explainAvailability(requestFor(hallA, 600, 660), createMockAdapter({ failWith: 'too-long' }));
    expect(res.error).toMatch(/exceeds 280/);
  });
  it('E12 output contradicting an unavailable decision is rejected', async () => {
    const res = await explainAvailability(requestFor(hallA, 570, 630), createMockAdapter({ failWith: 'contradiction' }));
    expect(res.source).toBe('fallback');
    expect(res.error).toMatch(/contradicts/);
  });
  it('E13 three sentences are rejected; two are accepted', () => {
    expect(validateExplanation('One. Two. Three.')).toMatch(/more than 2/);
    expect(validateExplanation('One. Two.')).toBeNull();
  });
  it('E14 the explanation feature never mutates the decision or bookings (AC1)', async () => {
    const before = JSON.stringify(sampleRooms);
    const decision = checkAvailability(hallA, { start: 570, end: 630 }, NOW);
    const snapshot = JSON.stringify(decision);
    await explainAvailability(requestFor(hallA, 570, 630), createMockAdapter({ failWith: 'contradiction' }));
    expect(JSON.stringify(decision)).toBe(snapshot);
    expect(JSON.stringify(sampleRooms)).toBe(before);
    expect(fallbackExplanation(requestFor(hallA, 570, 630)).source).toBe('fallback');
  });
  it('E15 (F1 regression) a non-Error throw produces a readable message, not "undefined"', async () => {
    const res = await explainAvailability(requestFor(hallA, 600, 660), { explain: async () => { throw 'boom'; } });
    expect(res.source).toBe('fallback');
    expect(res.error).toBe('Provider failure: boom');
  });
  it('E16 (F4 regression) an unrecognised reason sentence maps to UNKNOWN, not ROOM_BLOCKED', () => {
    expect(reasonCodeFromDecision({ status: 'unavailable', reason: 'Some new wording.' })).toBe('UNKNOWN');
    expect(reasonCodeFromDecision({ status: 'unavailable', reason: labC.blockReason! })).toBe('ROOM_BLOCKED');
    expect(reasonCodeFromDecision({ status: 'unavailable', reason: 'This room is currently blocked.' })).toBe('ROOM_BLOCKED');
  });
});
