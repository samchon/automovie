# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.subscribe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Listeners are told only when a snapshot field changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a listener and returns its release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/playback/publishViewerTransport.ts:18` calls listeners in one loop, so a throwing listener stops the others from hearing the change. Repair: call all, then rethrow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/placeViewerTransport.test.ts` drives internal state (it checks when readers are told; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `subscribe`.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.getSnapshot

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`src/internal/playback/initializeViewerTransport.ts:27` admits `settings.interval` without comparing it with `available`, unlike `set`: a constructed transport can report and play an interval beyond the source's range. Repair: refuse it in the constructor as `set` does.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input; the same object returns until something changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each transport replaces, never edits, its own snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/initializeViewerTransport.test.ts` drives internal state (it covers the opening state and settings; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `getSnapshot`.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/playViewerTransport.test.ts` drives internal state (it covers restart, sound anchoring, supersede and refusal (8 tests); passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `play`.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/freezeViewerTransport.test.ts` drives internal state (it covers pause during a freeze; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `pause`.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.seek

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

A seek made during a freeze does not cancel the resume: `src/internal/playback/seekViewerTransport.ts:27` stops the clock but, unlike `pauseViewerTransport.ts:7`, leaves `held.playing` true, so the last release plays on from the sought second although seek is documented to stop. Repair: clear it in seek.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/playback/clampViewerSecond.ts:13-14` turns NaN into the range start without saying so; only a second outside the range is documented to move. Repair: refuse NaN.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The cursor moves only after a synchronous producer accepted the second; a refusal keeps the displayed one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/seekViewerTransport.test.ts` drives internal state (it covers clamping and one refusal; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `seek`.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/tickViewerTransport.test.ts` drives internal state (it varies rates, frame grids, frame rates, loops and refusals (9 tests); passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `tick`.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.set

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

A running clock first reaches its second under the old declaration, then continues; a sounding source restarts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An interval outside `available` is refused by name and the clock stays. A clock the film refuses throws `The transport cannot advance on this interval.` (`packages/film/src/internal/transport/playback.ts`), which does not say whether rate, interval or grid was wrong. Repair: name the refused field.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The change is admitted before anything moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/setViewerTransport.test.ts` drives internal state (it covers rate and interval changes and refusals (6 tests); passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `set`.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.setInterval

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

It stops through `seek`, which keeps a freeze's resume (`src/internal/playback/seekViewerTransport.ts:27`), so an interval chosen during a capture plays on after release although it is documented to stop. Repair: clear the held resume.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A bound outside `available` and an interval the film clock refuses are refused before anything stops.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Refusal leaves the transport as it was.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/setViewerTransport.test.ts` drives internal state (it covers selecting and refusing a review interval; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `setInterval`.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.prototype.freeze

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The clock stands while held, but a `seek` or `setInterval` made then is followed by playback at the last release (`src/internal/playback/seekViewerTransport.ts:27`). Repair: let them clear the held resume as `pause` does.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A disposed transport refuses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Releases nest and run once; after disposal they do nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/freezeViewerTransport.test.ts` drives internal state (it covers nesting and resume rules (3 tests); passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `freeze`.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/disposeViewerTransport.test.ts` drives internal state (it covers a throwing pause and a repeat; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through `dispose`.

- satisfied: false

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

Unproven through the public SDK: `src/internal/playback/readReviewInterval.test.ts` calls the internal helper, not this member (it covers defaults, exponents, speeds and refusals (3 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerTransport.readInterval` on unrelated inputs.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/playViewerTransport.test.ts` drives internal state (it passes the port as a double; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through a constructed transport.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/disposeViewerTransport.test.ts` drives internal state (it passes the port as a double; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through a constructed transport.

- satisfied: false

# src/transport/AutoMovieViewerTransport.ts#AutoMovieViewerTransport.IAudio.elapsed

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The transport reads it only while sounding, but the package's own source breaks the stated promise of a negative value before it sounds (`src/internal/playback/createAudioSource.ts:156-157`). Repair: return a negative value until a start.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Absent, the wall clock times playback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/playViewerTransport.test.ts` drives internal state (it passes the port as a double; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through a constructed transport.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/disposeViewerTransport.test.ts` drives internal state (it passes the port as a double; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through a constructed transport.

- satisfied: false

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

Unproven through the public SDK: no test constructs `AutoMovieViewerTransport`. `src/internal/playback/tickViewerTransport.test.ts` drives internal state (it passes the port as a double; passed in CI `unit (rest)` 160235514070). Repair: drive these cases through a constructed transport.

- satisfied: false
