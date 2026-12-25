# src/services/AutoMoviePhysicsFlightTiming.ts#AutoMoviePhysicsFlightTiming.time

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/free-flight/timeFlight.ts` and `timeShot.ts` read a body, gravity, an interval, solids and wishes. No kind of thrown thing is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`ASSUMED = 1 s` (`timeFlight.ts:64`, `timeShot.ts:9`, `timePass.ts:23`) and `DOUBLINGS = 8` (`timePass.ts:20`) have no work and do not rescale. Repair: derive them from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Equal requests give equal ranges.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

An assumed time is told as a finding (`timeFlight.ts:52-57`), and unmet statements are told beside the nearest time (`src/services/AutoMoviePhysicsFlightTiming.test.ts:171`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFlightTiming.test.ts` has nine cases and no rescaling of length and time together. Repair: add one. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
