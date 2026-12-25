# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.subscribe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Listeners are told after each changed snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns its release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/playhead/publishInspectorPlayhead.ts:20` calls listeners in one loop, so a throwing listener stops the others. Repair: call all, then rethrow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests reach this member only in part: no public test subscribes. `src/internal/playhead/publishInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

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

Public tests reach this member only in part: tests set durations but not the shortened second, the kept interval or the refusal. `src/internal/playhead/setInspectorPlayheadDuration.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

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

Public tests reach this member only in part: toggle is covered, the restart from the end is not. `src/internal/playhead/playInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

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

Public tests reach this member only in part: toggle is covered, a pause between frames of a grid is not. `src/internal/playhead/advanceInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.seek

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Shows the nearest second of the subject, of the played interval while playing, and counts only real moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playback/clampViewerSecond.ts:13-14` turns NaN into the range start without saying so. Repair: refuse NaN.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests reach this member only in part: clamping is covered by key steps, jump counting while playing is not. `src/internal/playhead/seekInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.setRate

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Changes only the preview speed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A rate that is not positive throws and keeps the clock. The film clock's refusal reads `The transport cannot advance on this interval.`, which does not name a bad rate. Repair: name the refused field.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests reach this member only in part: positive rates are set, no refusal is. `src/internal/playhead/advanceInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.set

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Admits the change by the film clock and moves a second outside a new interval to its end.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An interval outside the duration is refused by name. The film clock's refusal reads `The transport cannot advance on this interval.`, which does not name a bad rate. Repair: name the refused field.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A refused change leaves the clock as it was.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests reach this member only in part: intervals are chosen, no refusal is. `src/internal/playhead/advanceInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false

# src/inspector/AutoMovieViewerInspectorPlayhead.ts#AutoMovieViewerInspectorPlayhead.prototype.advance

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Moves by wall seconds times rate on the film clock and stops at the end or repeats, counting the repeat.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playhead/advanceInspectorPlayhead.ts:14` rejects only `<= 0`, and `packages/film/src/internal/transport/playback.ts` only `elapsed < 0`, so NaN wall time with no frame grid makes the shown second and cursor NaN. A negative time is ignored silently. Repair: refuse non-finite and negative time.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A refused step pauses and rethrows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests reach this member only in part: one public consumer advances it in `createInspectorSound.test.ts`; end, loop and grid cases are internal. `src/internal/playhead/advanceInspectorPlayhead.test.ts` covers that on internal state (passed in CI `unit (rest)` 160235514070). Repair: move those cases to the public class.

- satisfied: false
