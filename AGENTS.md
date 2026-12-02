# AGENTS.md — Smart Campus Room Availability Checker

## Project (Assignment #04)
Single-page web app: a student checks whether a room is available for a requested
time interval. Fictional booking data, adjustable "current campus time"
(tests use now = 540 = 09:00). The app returns a decision
(available / unavailable + reason) only.
Stack: Vite + React + TypeScript, Vitest for tests, Tailwind for styling.

## Structure
- src/lib/availability.ts — pure booking rules: checkAvailability(room, interval, now),
  overlapsExisting(start, end, bookings). Exports MAX_BOOKING_MINUTES, MINUTES_IN_DAY.
- src/lib/filtering.ts — pure catalog filter F1–F2 (filterRooms, hasCapacity, hasEquipment,
  usableRooms). Keeps blocked rooms visible so the UI can mark them; F3 is enforced by checkAvailability.
- src/lib/time.ts — HH:MM <-> minutes helpers, parseInterval.
- src/components/RequirementsForm.tsx — attendees + equipment inputs (F1, F2). Presentation only.
- src/components/TimeField.tsx — one HH:MM input. Presentation only.
- src/components/DecisionPanel.tsx — color-coded result (AC6). Presentation only.
- src/components/RoomDetails.tsx — right-hand panel: metadata, equipment, bookings. Presentation only.
- src/lib/explain/contract.ts — Explain-availability contract, reason codes, validateRequest/validateExplanation.
- src/lib/explain/adapter.ts — MOCK LLM adapter + explainAvailability orchestrator (timeout, fallback). No network, no secrets.
- src/components/ExplainPanel.tsx — optional "Explain availability" button; labels output as AI-generated. Presentation only.
- src/App.tsx — state + wiring; calls checkAvailability; no business rules.
- src/sampleData.ts — fictional rooms + bookings fixture (one data shape: {start, end} in minutes).
- src/types.ts — Room, Booking, Equipment catalog, RoomRequirements, IntervalCheck, Decision.
- src/**/*.test.ts(x) — Vitest suites: availability (AC1–AC5), filtering (F1–F5), time helpers, App UI.

## Acceptance criteria (must stay unchanged)
- AC1 — reject start >= end and requests in the past (start <= now).
- AC2 — reject durations longer than 120 minutes (end - start <= 120 allowed).
- AC3 — reject a blocked room (room.blocked === true).
- AC4 — reject overlaps; intervals touching only at endpoints are allowed
  (strict comparison: start < booking.end && booking.start < end).
- AC5 — decision is a pure function: never mutate room or bookings.
- AC6 — keep clear UI feedback on desktop and narrow/mobile width.

## Filtering rules (must stay unchanged)
- F1 — capacity >= attendees (hasCapacity).
- F2 — room must contain ALL selected equipment (hasEquipment).
- F3 — a blocked room is never reported available (enforced by checkAvailability / AC3).
- F4 — empty state shown when no room matches.
- F5 — changing the room (or any input) clears and refreshes the previous result.

## Explain-availability rules (Practice #11, must stay unchanged)
- The LLM/mock adapter never decides availability and never changes bookings; it receives {isAvailable, reasonCode} and may only paraphrase.
- Input and output are validated (lengths, HH:MM, ≤ 2 sentences, no markup); any failure → deterministic fallback.
- Generated text is always labelled as AI-generated / fallback in the UI (AC5).
- API keys only on a server; the browser build must contain no secret. Mock mode is the default.

## Constraints (forbidden scope changes)
- Do not change the existing UI layout, texts or result messages.
- Do not change src/sampleData.ts fixture values.
- Do not weaken, delete or rename existing tests T01–T18.
- Do not add or remove npm dependencies.

## Forbidden actions (hard denylist)
- No backend, no login, no auth, no database, no Supabase client usage, no saving of bookings.
  (Note: @supabase/supabase-js was removed from package.json in change M2. Adding any database
  client (Supabase or otherwise) remains forbidden.)
- No new rooms, no mutation of sampleData.ts fixture values.
- No secrets, no env reads (import.meta.env / process.env), no network calls, no external deployment or hosting.
- No DOM injection sinks (dangerouslySetInnerHTML, innerHTML, eval).
- Do not weaken, delete or rename existing tests T01–T18, nor the F1–F5 / time / UI suites.

## Engineering rules
- Prefer pure functions and the smallest possible change.
- Use at most 2 design patterns, and only with a written justification
  (problem -> pattern -> expected benefit). No Singleton, Factory or class
  hierarchies without a concrete need.
- Adapter is allowed only if two genuinely different booking-data shapes exist.
- Strategy is allowed only if two genuinely required availability policies exist.
- Keep the core rule in src/lib/ independent of React and of the fixture.

## Commands
- Install: npm install
- Dev preview: npm run dev   (NOTE: long-running dev servers are blocked in this environment; do not attempt to start one)
- Tests: npm test            ( = vitest run ; 61 tests: AC1–AC5, F1–F5, time helpers, explain feature, UI )
- Typecheck: npm run typecheck
- Lint: npm run lint
- Build: npm run build

## Safe commands (run without approval)
Read-only verification only: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npx vitest run`, `npm audit`.
No other command is pre-approved. Do not run `npm run dev` here.

## Verification and reporting (review gates)
- Run the full test suite, typecheck, and build before AND after every change; all must pass.
- Report: list of changed files, the rationale for each change, exact test
  command and output (passed/failed counts), typecheck result, build result, and any remaining limitation.
- Do not propose a change for acceptance until `npm test`, `npm run typecheck`, and `npm run build`
  all pass, and their real output is shown. Do not report pass counts from memory.
- Add focused regression tests for any extracted/changed module.
- Any diff must be reviewed and explicitly approved by a human before it is applied.
