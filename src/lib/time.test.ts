import { describe, it, expect } from 'vitest';
import { timeStringToMinutes, minutesToTimeString } from './time';

describe('timeStringToMinutes', () => {
  it('"09:00" -> 540', () => expect(timeStringToMinutes('09:00')).toBe(540));
  it('"00:00" -> 0', () => expect(timeStringToMinutes('00:00')).toBe(0));
  it('"23:59" -> 1439', () => expect(timeStringToMinutes('23:59')).toBe(1439));
  it('"24:00" -> null (invalid hour)', () => expect(timeStringToMinutes('24:00')).toBeNull());
  it('"9:00" -> 540 (single-digit hour accepted)', () => expect(timeStringToMinutes('9:00')).toBe(540));
  it('"abc" -> null', () => expect(timeStringToMinutes('abc')).toBeNull());
  it('"" -> null', () => expect(timeStringToMinutes('')).toBeNull());
});

describe('minutesToTimeString', () => {
  it('540 -> "09:00"', () => expect(minutesToTimeString(540)).toBe('09:00'));
  it('0 -> "00:00"', () => expect(minutesToTimeString(0)).toBe('00:00'));
  it('1439 -> "23:59"', () => expect(minutesToTimeString(1439)).toBe('23:59'));
});
