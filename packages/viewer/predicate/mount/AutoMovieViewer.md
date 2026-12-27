# src/mount/AutoMovieViewer.ts#AutoMovieViewer.mount

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Asks the producer for the film clock's second since the first frame and counts only completed frames. `Number.MAX_VALUE` in `startMountClock.ts` stands for a clock without an end. A producer that draws owns its frame. A default draw follows `AutoMovieRenderStyle.draw` in the fitted picture area with the host's renderer policy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`AutoMovieViewer.IMountOptions.onError` accepts a failure listener that `src/internal/display/runViewerMount.ts` invokes with the error (or combined cleanup `AggregateError`) after stopping and releasing the mount; when omitted, the error is still rethrown after cleanup. Verified by `src/internal/display/runViewerMount.test.ts` (11/11 tests passing).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Stop cancels the frame, closes the film clock, retires a held freeze, resets shadows and releases the renderer; a failed setup releases what it made.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/display/mountDisplay.test.ts` runs what the public mount does with its own renderer, on a perspective box and parallel sphere. It switches styles during playback, checks the submitted materials and counts default and producer-owned drawings. The public operation itself, and the full clock, resizing and failure cases in `runViewerMount.test.ts`, still need coverage through it.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.release

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Runs the loop stop before shadows and renderer are released.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Every step is attempted and failures are thrown to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Geometry and materials stay the caller's, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/mount/AutoMovieViewer.test.ts` calls `AutoMovieViewer.release` directly with a recording renderer and scene, verifying cleanup order and full cleanup even when `stopLoop` throws (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IHandle.completeFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Publishes the host's own draw at its given second, or keeps the completed clock for a guide redraw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Refuses after stop, a negative or non-finite second and a second other than the producer's completed one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It opens nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewer.mount().completeFrame` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IHandle.stop

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

No frame is asked for after it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Cleanup failures reach the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Runs once and attempts the loop stop, shadow reset and renderer release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewer.mount().stop` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.onSize

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told before the first frame and on each new size, with `wanted` when the device gives fewer pixels.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw during setup refuses the mount; later it stops the loop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the `onSize` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.onRefused

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told why the camera cannot draw when the reason changes, and null when it can again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

The reason names the camera and the broken matrix; without the listener the mount stops with it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the `onRefused` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.onDrawn

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told once for each finished drawing with its second and running index, before the browser shows it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw stops the mount, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (11 tests); verified passing). Repair: drive the same cases through the `onDrawn` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.onError

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once with the loop error (or combined restoration error) after the mount stops and releases its renderer and shadows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Delivers frame-loop failures to the caller instead of letting them escape `requestAnimationFrame` uncaught; when omitted, the failure is rethrown after cleanup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Invoked only after `restoreState([stop], { error })` has stopped the loop and attempted all cleanup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` verifies `onError` on the internal helper (11/11 tests passing), not through `AutoMovieViewer.mount` in a browser. Repair: drive `onError` through `AutoMovieViewer.mount` in a browser or WebGL double.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.completedFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read after a frame; only a new record is published, under its own second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A record at another second than requested throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the `completedFrame` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.redrawCompleted

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Given the authoritative second for a restore or redraw, and the freshness of its result is checked.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw restores the previous camera and time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It is the host's draw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the `redrawCompleted` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false

# src/mount/AutoMovieViewer.ts#AutoMovieViewer.IMountOptions.freezeCompleted

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Pauses at the outermost freeze and resumes only on the last normal release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw leaves no freeze held; a failed release closes the controller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The release gets false on stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/runViewerMount.test.ts` calls the internal helper, not this member (it drives the frame loop with recording ports (10 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the `freezeCompleted` option of `AutoMovieViewer.mount` on unrelated inputs.

- satisfied: false
