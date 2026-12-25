# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.subscribe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Listeners are told only when a snapshot field changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a listener and returns its release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/playback/publishViewerTransport.ts` invokes every subscribed listener in turn even when one throws, then rethrows the single error or an `AggregateError`. Verified by `src/transport/AutoMovieViewerTransport.test.ts` (12/12 files, 79/79 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` constructs `AutoMovieViewerTransport` and verifies `subscribe` notification, throwing-listener isolation and unsubscribe (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.getSnapshot

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`src/internal/playback/initializeViewerTransport.ts` validates `settings.interval` against `available` (including finiteness) before admitting the clock, refusing out-of-range intervals in the constructor just as `set` does. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input; the same object returns until something changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each transport replaces, never edits, its own snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` constructs `AutoMovieViewerTransport` with custom settings and verifies `getSnapshot` initial state and out-of-range constructor refusals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.play

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Starts from the cursor, or the interval's start when at its end or outside; anchors after the sound sounds and drops a superseded start.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A sound refusal is recorded in `error`, pauses and is rethrown; a disposed transport refuses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A later action supersedes the pending start by generation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` exercises `AutoMovieViewerTransport.prototype.play` across continuous, loop and audio-backed transports (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.pause

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Stops on the displayed second, and also cancels the resume a freeze would give.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Stops the clock, closes its compiler session and pauses the sound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` exercises `AutoMovieViewerTransport.prototype.pause` directly, including during a freeze and with audio (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.seek

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`src/internal/playback/seekViewerTransport.ts` clears `state.held.playing = false` before stopping, so a `seek` during a `freeze` does not resume playback when the freeze is released. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playback/clampViewerSecond.ts` throws a `RangeError` for non-finite inputs (`NaN`, `Infinity`, `-Infinity`) before mutating state, while finite out-of-range seconds clamp to the nearest available end. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The cursor moves only after a synchronous producer accepted the second; a refusal keeps the displayed one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives `seek` through `AutoMovieViewerTransport` for clamping, non-finite refusal and freeze cancellation (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.tick

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Places the second the film clock gives for the elapsed time, places nothing twice and places the exact end before stopping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused clock or placement stops, keeps the last displayed second, sets `error` and rethrows; an asynchronous rejection reaches the snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

At most one asynchronous placement is pending and a disposed transport ignores its result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives `tick` through `AutoMovieViewerTransport` across once-end, loop wrap, rate changes and audio-driven time (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.set

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

A running clock first reaches its second under the old declaration, then continues; a sounding source restarts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An interval outside `available` is refused by name, and `src/internal/playback/admitViewerClock.ts` refuses invalid `rate`, `interval` or `grid` with a `RangeError` naming the rejected field while keeping the clock unchanged. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The change is admitted before anything moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives `set` through `AutoMovieViewerTransport` across continuous rate changes, loop mode switches and named field refusals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.setInterval

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`setViewerTransportInterval` stops through `seekViewerTransport`, which clears `state.held.playing = false` so selecting an interval during a freeze stays paused after release. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A bound outside `available` and an interval the film clock refuses are refused before anything stops.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Refusal leaves the transport as it was.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` exercises `setInterval` through `AutoMovieViewerTransport`, including freeze-resume cancellation (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.freeze

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The clock stands while held, and `pause`, `seek`, and `setInterval` all clear `held.playing` so the final release stays paused when any of them intervened. Verified by `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A disposed transport refuses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Releases nest and run once; after disposal they do nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` exercises nested `freeze` releases, once-only semantics, and cancellation by `pause`, `seek` and `setInterval` (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Stops without moving the displayed second and drops a pending placement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A repeated call does nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Listeners are cleared, clock and sound are stopped and the source is disposed in `finally`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` calls `dispose` repeatedly on a constructed `AutoMovieViewerTransport` and checks post-disposal refusal and single audio disposal (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.readInterval

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the address's bounds and speed, the available bounds and speed 1 when omitted, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Non-decimal text, a bound outside the range and what the film clock refuses each throw with the URL names and values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It reads the parameters and range only; the probe clock is closed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives `AutoMovieViewerTransport.readInterval` across defaults, exponents, speeds and refusals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IAudio.play

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called with the cursor, rate and loop range when playback starts or restarts; the clock anchors after it resolves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A rejection pauses, sets `error` and reaches the caller of `play`; a superseded one is dropped.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A later action calls `pause` and ignores its result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` constructs `AutoMovieViewerTransport` with an `IAudio` collaborator and verifies `play` invocation and audio-driven playback (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IAudio.pause

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called at every stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error passes to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`dispose` of the source still runs when it throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` constructs `AutoMovieViewerTransport` with an `IAudio` collaborator and verifies `pause` on stop and disposal (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IAudio.elapsed

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The transport reads `elapsed()` while sounding and holds at the start while it is negative; `createAudioSource` now returns `-1` (negative) before the first start and after pause. Verified by `src/audio/AutoMovieViewerAudio.test.ts` and `src/transport/AutoMovieViewerTransport.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Absent, the wall clock times playback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives negative and positive `IAudio.elapsed()` values through a constructed `AutoMovieViewerTransport` (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IAudio.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once when the transport is disposed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error passes to the caller of `dispose`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Runs in `finally` after the stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` verifies single `IAudio.dispose()` invocation on repeated `AutoMovieViewerTransport.dispose()` (verified passing, 12/12 files, 79/79 tests).

- satisfied: true

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IOptions.now

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read in milliseconds to anchor and advance the clock while no sound times it; `performance.now` by default.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A time before the anchor places nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/transport/AutoMovieViewerTransport.test.ts` drives a constructed `AutoMovieViewerTransport` through injected `IOptions.now` wall time across continuous, once and loop intervals (verified passing, 12/12 files, 79/79 tests).

- satisfied: true
