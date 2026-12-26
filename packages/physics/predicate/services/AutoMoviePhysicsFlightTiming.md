# src/services/AutoMoviePhysicsFlightTiming.ts#AutoMoviePhysicsFlightTiming.time

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/free-flight/timeFlight.ts` and `timeShot.ts` read a body, gravity, an interval, solids and wishes. No kind of thrown thing is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Ballistic kinematics solve exact roots whenever gravity, speed, or height sets a scale; `findPass.ts` derives its pass bracket adaptively from trajectory curvature and `near` (Burden & Faires, 9th ed., ch. 3.4); `DOUBLINGS = 8` (`timePass.ts:16-21`, dimensionless 256× vacuum-time cap returning nearest pass with finding when exhausted) rescales with time units; and the fixed film-second fallback `ASSUMED = 1 s` (`timeFlight.ts`, `timeShot.ts`, `timePass.ts`) is used only when no physical scale exists and is always reported via a `"missing"` finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Equal requests give equal ranges.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

An assumed time is told as a finding (`timeFlight.ts:52-57`), and unmet statements are told beside the nearest time (`src/services/AutoMoviePhysicsFlightTiming.test.ts:171`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFlightTiming.test.ts` covers unrelated heights, speeds, air drag, conflict/missing findings, and simultaneous length/time rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
