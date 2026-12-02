/** Convert "HH:MM" to minutes from midnight. Returns null on bad input. */
export function timeStringToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Convert minutes from midnight to "HH:MM". */
export function minutesToTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Parse two HH:MM strings into an interval. Returns null when either is malformed,
 * so the UI has a single place to decide what "invalid input" means.
 */
export function parseInterval(startText: string, endText: string): { start: number; end: number } | null {
  const start = timeStringToMinutes(startText);
  const end = timeStringToMinutes(endText);
  if (start === null || end === null) return null;
  return { start, end };
}
