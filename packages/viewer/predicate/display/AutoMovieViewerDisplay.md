# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.createClock

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The completed second changes only through `complete`, which takes the given second, else the running producer's, else the last one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A negative or non-finite second is refused before the producer runs or the completion changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each clock holds its own two values; `run` restores the outer producer second in `finally`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/display/createDisplayClock.test.ts` calls `AutoMovieViewerDisplay.createClock` through the public root with zero, later, nested, refused and invalid seconds. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IClock.current

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the last completed second, never a requested one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input and cannot fail.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/display/createDisplayClock.test.ts` calls `AutoMovieViewerDisplay.createClock` through the public root with zero, later, nested, refused and invalid seconds. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IClock.run

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gives the requested second to completions made inside the producer only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Refuses a negative or non-finite second before producing, naming the need for nonnegative seconds; a producer error passes to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The previous producer second is restored in `finally`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/display/createDisplayClock.test.ts` calls `AutoMovieViewerDisplay.createClock` through the public root with zero, later, nested, refused and invalid seconds. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IClock.complete

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Commits exactly the given, producing or last second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Refuses a negative or non-finite second and keeps the last completion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/display/createDisplayClock.test.ts` calls `AutoMovieViewerDisplay.createClock` through the public root with zero, later, nested, refused and invalid seconds. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.createUpload

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Posts the metadata unchanged with the picture as a data URL under `png`, the key the documentation names, whatever the picture's type.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A response that is not ok rejects with its body, and a read failure or abort rejects with its cause.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The abort listener is removed when the read ends; the signal stops the read and the request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/createDisplayUpload.test.ts` calls the internal helper, not this member (it posts to a recording fetch and rejects one refusal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createUpload` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.createSave

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Facts are cloned and pixels copied at the completed draw; one picture is sent at a time and the newest waits, with width, height, session, generation and sequence of that copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failed copy, encoding, retain or send goes to `failed`, else to `console.warn`, and the waiting picture is kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`dispose` aborts the send, empties the waiting surface and forbids further copies; state belongs to the returned publication.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublication.active

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

False only after `dispose`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublication.prepare

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Stages a copy without publishing it, and only before the first commit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns false when disposed, already published or when the copy reports its failure through `failed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A newer copy drops the older surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublication.commit

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Publishes the staged copy, else a new one, under the given session and generation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns false when disposed or nothing can be copied; a copy failure reaches `failed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Only this publication's identity changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublication.changed

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Copies and publishes under the identity in force.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns false before the first commit, after disposal or on a failed copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A newer copy drops the waiting one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublication.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Closes publication for good.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A repeated call does nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It aborts the running send and empties the waiting surface once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it covers ordering, newest-next, a failed encode or send and disposal; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublicationRequest.copy

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`createViewerDisplayPublication` publishes only after `copy` returns true.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A false return leaves the pending state as it was.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It is the caller's snapshot; `release` ends it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public call accepts or returns `IPublicationRequest`: only the internal `createViewerDisplayPublication` consumes it, so `copy` cannot be exercised through the public SDK (`src/internal/display/createViewerDisplayPublication.test.ts` drives the internal function). Repair: remove the type from the public surface or expose the factory and test it.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublicationRequest.start

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Receives the committed session and generation unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its errors pass to the caller of `commit` or `changed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Not called after `dispose`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public call accepts or returns `IPublicationRequest`: only the internal `createViewerDisplayPublication` consumes it, so `start` cannot be exercised through the public SDK (`src/internal/display/createViewerDisplayPublication.test.ts` drives the internal function). Repair: remove the type from the public surface or expose the factory and test it.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IPublicationRequest.release

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once when the publication closes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error passes to the caller of `dispose`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A second `dispose` does not call it again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public call accepts or returns `IPublicationRequest`: only the internal `createViewerDisplayPublication` consumes it, so `release` cannot be exercised through the public SDK (`src/internal/display/createViewerDisplayPublication.test.ts` drives the internal function). Repair: remove the type from the public surface or expose the factory and test it.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.createFrameControl

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The controller reads the mount's completed second and camera and draws only through the given `redraw`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Every operation refuses once closed, once a release failed or when `assertActive` throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

State belongs to the returned controller; `dispose` retires a held producer once without resuming it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControl.frame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Runs the producer only while no freeze holds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Refuses on a closed or failed controller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It starts nothing of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControl.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Closes the controller without advancing time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A release failure passes to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Runs once and calls the held release with false.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICompletedFrameControl.capture

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the camera snapshot and the completed second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An unsupported camera is refused with its requirement, and nothing changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The snapshot holds copies, not the camera.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICompletedFrameControl.restore

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Restores the camera, rebases the clock and redraws the transferred second; a failed redraw puts back the previous camera and second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A non-finite or negative time and an invalid camera state are refused before the camera moves; a redraw error is rethrown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Only the mount's camera and clock change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICompletedFrameControl.redraw

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Redraws the completed second, not a newer one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Refuses on a closed controller and passes producer errors on.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It holds no resource.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICompletedFrameControl.freeze

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Freezes nest; the last release rebases to the completed second before resuming, so held time is never played.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failed release is kept and rethrown by every later operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each release runs once, and only the outermost pauses and resumes the producer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControlRequest.assertActive

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`controlDisplayFrame` calls it before every operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its refusal passes to the operation's caller before any change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It opens nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControlRequest.currentSeconds

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`controlDisplayFrame` calls it for the captured, redrawn and resumed second, without change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error passes to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControlRequest.rebase

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`controlDisplayFrame` calls it before a restored draw and before a resumed tick.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failed restore rebases back to the previous second and rethrows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The clock it moves is the caller's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControlRequest.redraw

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`controlDisplayFrame` calls it with the authoritative second of a restore or redraw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw restores the previous camera and time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It is the caller's draw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameControlRequest.freezeCompleted

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`controlDisplayFrame` calls it at the outermost freeze only; its release gets true on the last normal release and false on stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw leaves no freeze held and reaches the caller of `freeze`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The release is called once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/controlDisplayFrame.test.ts` calls the internal helper, not this member (it covers capture, restore, redraw and freeze leases on doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createFrameControl` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.publishCompletedFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Delivers the given frame as `detail`, with `changed` set only for an explicit draw; the frame object is not edited.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Without the attribute `data-automovie-frame-observer="on"` nothing is sent, the opt-in the method names; listener errors stay with the DOM dispatch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/publishDisplayFrame.test.ts` calls the internal helper, not this member (it covers the opt-in and explicit draws on canvas doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.publishCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameCanvas.getAttribute

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`publishDisplayFrame` reads only `data-automovie-frame-observer`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A canvas without it receives no event.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/publishDisplayFrame.test.ts` calls the internal helper, not this member (it passes canvas doubles with and without the attribute; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `publishCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IFrameCanvas.dispatchEvent

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Receives one `automovie:completed-frame` event for each published frame of an opted-in canvas.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A canvas without the method receives nothing, as the optional member declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/publishDisplayFrame.test.ts` calls the internal helper, not this member (it records dispatched events; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `publishCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.redrawCompletedFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Succeeds only when a completion at exactly the requested second happened or a new matching frame was published.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A negative or non-finite second is refused before producing; a redraw without a new frame or at another time throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It keeps nothing between calls and only calls the given ports.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IRedrawCompletedFrameOptions.completedCount

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read before and after `produce` to detect a completion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An unchanged count without a new frame is an error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IRedrawCompletedFrameOptions.completedSeconds

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Compared exactly with the requested second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A difference throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IRedrawCompletedFrameOptions.readFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read before and after `produce`; the same object is a stale frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An absent or unchanged frame throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IRedrawCompletedFrameOptions.produce

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once with the requested second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw passes to the caller before anything is published.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The draw is the caller's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IRedrawCompletedFrameOptions.publish

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called with the new frame and the requested second only when the producer did not count it itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A frame at another second is refused before publishing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/redrawDisplayFrame.test.ts` calls the internal helper, not this member (it covers completed, newly published, stale, mistimed and negative cases (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.redrawCompletedFrame` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ISaveRequest.observe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read at the completed draw and cloned, so later edits do not change the sent facts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Undefined saves nothing; a throw reaches `failed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it passes these ports as doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ISaveRequest.paint

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Replaces the canvas copy: the surface it sizes is what is encoded.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw empties the surface and reaches `failed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The surface is emptied after encoding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it passes these ports as doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ISaveRequest.retain

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gets the encoded blob that is then sent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw reaches `failed` and that picture is not sent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The blob is the host's to keep.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it passes these ports as doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ISaveRequest.send

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gets one picture at a time with its own facts; while it runs only the newest waits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A rejection reaches `failed`, except after disposal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The signal is aborted on `dispose`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it passes these ports as doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ISaveRequest.failed

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gets the cause unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Without it the cause goes to `console.warn`; nothing is swallowed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/saveDisplayFrame.test.ts` calls the internal helper, not this member (it passes these ports as doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createSave` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.createViewportResize

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Resizes the buffer only on a changed size, caps it at the device's own limits and reports whether raster or projection changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A pixel ratio that is not a positive finite number throws with its value. An area without a pixel returns false and changes nothing, as a hidden canvas is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each call of the factory holds its own last size; renderer and camera are changed only through their resize.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/createViewportResize.test.ts` calls the internal helper, not this member (it varies sizes, ratios, camera classes, hidden areas and device limits; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createViewportResize` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.IViewportCamera.resize

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called with CSS pixels before the first picture and on each new size only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw leaves the size unrecorded, so it is asked again, and reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The camera stays its owner's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/display/createViewportResize.test.ts` calls the internal helper, not this member (it varies sizes, ratios, camera classes, hidden areas and device limits; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerDisplay.createViewportResize` on unrelated inputs.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.applyCaptureCanvasSize

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Writes the given CSS pixels as `px` strings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/display/applyCaptureCanvasSize.ts:12` tests `<= 0`, so NaN, which is not positive, is written as `NaNpx`, and infinity as `Infinitypx`; a skipped size says nothing either way. Repair: require finite positive numbers and refuse others by name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Only the two style properties of the caller's canvas change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. Repair: call `AutoMovieViewerDisplay.applyCaptureCanvasSize` with positive, zero, negative and non-finite sizes.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICameraState.capture

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the native camera's local pose, projection, view offset and lens; a projection its lens does not give is refused rather than approximated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A camera with a parent, without auto-updated matrices or of another class is refused with the requirement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The snapshot holds copies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public call accepts or returns `ICameraState`: the camera state is reachable only as `createFrameControl`'s control, so this member cannot be exercised as declared. `src/internal/display/createViewerCameraState.test.ts` drives the internal factory (4 tests). Repair: remove the type from the public surface or expose the factory and test it.

- satisfied: false

# src/display/AutoMovieViewerDisplay.ts#AutoMovieViewerDisplay.ICameraState.restore

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Applies pose and lens only when they give the transferred projection exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Another type, degenerate pose, invalid lens, view or layer mask is refused by name before the camera changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Validation runs on a clone; only the given camera is written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public call accepts or returns `ICameraState`: the camera state is reachable only as `createFrameControl`'s control, so this member cannot be exercised as declared. `src/internal/display/createViewerCameraState.test.ts` drives the internal factory (4 tests). Repair: remove the type from the public surface or expose the factory and test it.

- satisfied: false
