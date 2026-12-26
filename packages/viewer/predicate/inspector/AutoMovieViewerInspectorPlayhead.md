# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.subscribe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Listeners are told after each changed snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns its release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/playhead/publishInspectorPlayhead.ts` invokes every subscribed listener even when one throws, then rethrows the single error or an `AggregateError`. Verified by `src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` (12/12 files, 79/79 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` drives `subscribe` on the public `AutoMovieViewerInspectorPlayhead`, including throwing-listener isolation and unsubscribe (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.getSnapshot

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The second shown, interval, grid, rate, mode and jump count of the clock; replaced only when a field changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each playhead owns its snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/inspection-ui/handleInspectorKey.test.ts` and `createInspectorSound.test.ts` read `getSnapshot` of the public class across other durations, rates and intervals, including its identity when nothing changed. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.setDuration

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Keeps the second and the chosen interval within the new duration without counting a jump.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A duration that is not finite and positive throws with its value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` exercises `setDuration` on the public class across clamped second, clamped interval, unchanged jump count and non-finite/non-positive refusals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.play

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

From the interval's end or outside it, starts at its start and counts a jump.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Without a duration it stays paused, as the snapshot shows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It starts no timer; the host's loop advances it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` exercises `play` on the public class for zero-duration refusal and restart from interval end counting a jump (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.pause

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Stops on the shown second and puts the clock back on it under a frame grid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Closes the clock's compiler session.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` exercises `pause` between frames of a grid on the public class and confirms re-anchoring (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.seek

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Shows the nearest second of the subject, of the played interval while playing, and counts only real moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playback/clampViewerSecond.ts` throws a `RangeError` for `NaN` and non-finite inputs while keeping the playhead unchanged. Verified by `src/inspector/AutoMovieViewerInspectorPlayhead.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` drives `seek` on the public class across paused clamping, playing interval clamping, jump counting and non-finite refusal (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.setRate

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Changes only the preview speed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playback/admitViewerClock.ts` refuses non-finite or non-positive rates with a `RangeError` naming `rate` and leaves the clock unchanged. Verified by `src/inspector/AutoMovieViewerInspectorPlayhead.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` drives positive rates and invalid-rate refusals on the public class (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.set

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Admits the change by the film clock and moves a second outside a new interval to its end.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An interval outside the duration is refused by name, and `src/internal/playback/admitViewerClock.ts` refuses invalid `rate`, `interval` or `grid` with a `RangeError` naming the rejected field. Verified by `src/inspector/AutoMovieViewerInspectorPlayhead.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A refused change leaves the clock as it was.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` drives interval clamping and named refusals for `rate`, `interval` and `grid` on the public class (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.advance

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Moves by wall seconds times rate on the film clock and stops at the end or repeats, counting the repeat.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playhead/advanceInspectorPlayhead.ts` refuses negative and non-finite `wallSeconds` with a `RangeError` before touching the clock, leaving the snapshot unchanged. Verified by `src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` and `src/internal/playhead/advanceInspectorPlayhead.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A refused step pauses and rethrows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/inspector/AutoMovieViewerInspectorPlayhead.test.ts` drives `advance` on the public class across rate scaling, exact end stop, loop wrap, frame grid and negative/non-finite refusals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true
