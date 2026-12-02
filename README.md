# Smart Campus Room Availability Checker

Single-page app (Vite + React + TypeScript). A student picks requirements (attendees, equipment),
chooses one of the matching fictional rooms and checks whether it is free for a time interval.
No backend, login, payments or database — all data is fictional and lives in `src/sampleData.ts`.

## Setup
Requires Node.js 18+ and npm.
```
git clone <this repository>
cd smart-campus-checker
npm install
```

## Run (dev preview)
```
npm run dev        # http://localhost:5173
```

## Test
```
npm test           # = vitest run  (63 tests: AC1–AC5 regression, F1–F5, time helpers, explain feature, UI)
npm run typecheck  # tsc --noEmit
npm run build      # production build
```

## Structure
| Path | Responsibility |
|---|---|
| `src/types.ts` | `Room`, `Booking`, `Equipment` catalog, `RoomRequirements`, `Decision` |
| `src/sampleData.ts` | fictional catalog — 4 rooms, each with capacity, equipment, blocked flag, own bookings |
| `src/lib/availability.ts` | booking rules AC1–AC5 (`checkAvailability`, `overlapsExisting`) — pure |
| `src/lib/filtering.ts` | catalog filtering F1–F3 (`filterRooms`, `hasCapacity`, `hasEquipment`, `usableRooms`) — pure |
| `src/lib/time.ts` | HH:MM ⇄ minutes helpers, `parseInterval` |
| `src/lib/explain/contract.ts` | "Explain availability" contract: `ExplainRequest`/`ExplainResponse`, reason codes, input/output validation |
| `src/lib/explain/adapter.ts` | MOCK LLM adapter (no key, no network), system instruction, timeout + deterministic fallback orchestrator |
| `src/components/*` | presentation only: `RequirementsForm`, `TimeField`, `DecisionPanel`, `RoomDetails`, `ExplainPanel` |
| `src/App.tsx` | state + wiring; no business rules |
| `src/**/*.test.ts(x)` | Vitest suites (AC, F, time, UI with Testing Library + jsdom) |

## Acceptance criteria preserved
AC1 valid time / future start · AC2 ≤ 120 min · AC3 blocked room · AC4 overlaps (touching allowed) ·
AC5 pure, no mutation · AC6 clear responsive feedback.

## New filtering rules
F1 capacity ≥ attendees · F2 room has ALL selected equipment · F3 blocked room never available ·
F4 empty state when nothing matches · F5 changing the room clears/refreshes the result.

## Optional AI feature: "Explain availability" (Practice #11)
After a deterministic result is shown, the student can press **Explain availability**. The decision
(`checkAvailability`) is the only source of truth; the explanation only paraphrases it.
Flow: input → validation → `checkAvailability` → `{ isAvailable, reasonCode }` → adapter → validated
`{ explanation }` → UI, labelled as AI-generated. The shipped adapter is a **clearly labelled mock**
(`src/lib/explain/adapter.ts`); a real adapter must run server-side with the key in an environment
variable, never in the browser. Failures (timeout, provider error, malformed or contradictory output)
produce a rule-based fallback and are shown as such.

## Team workflow (Practice #13)
* `main` is protected by convention: nobody pushes to it directly.
* Every change starts from an issue, lives on a feature branch (`fix/<topic>`), and comes back through a pull request.
* A pull request needs: linked issue, description of the problem, list of changed files, test command + output, risks, and at least one human review before merge.
* AI assistants may review the diff in read-only mode; every AI finding must be independently verified (confirmed / unverified / unsupported) before it is acted on.

## Secrets and generated files
No secrets are required (the explain adapter is a mock, no API key). `.gitignore` excludes `node_modules/`, `dist/`, `*.log` and `.env*` files.
