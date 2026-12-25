# src/audio/AutoMovieViewerAudio.ts#AutoMovieViewerAudio.planPlayback

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The compiler's `film.audioStarts` decides every start; `planAudioPlayback` only collects them in cue order and passes delay, offset, duration, gain, pan and rate unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused clock returns the compiler's failure. Each refused cue is an error naming its cue, the others keep their starts, and compiler warnings are returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

A compiler session opened for the call is closed in `finally`; a borrowed one is left open. The cues, clock and assets are only read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/audio/AutoMovieViewerAudio.test.ts` calls `AutoMovieViewerAudio.planPlayback` directly across varying playback speeds, future and expired cues, missing assets and changed digests, alongside `src/internal/playback/planAudioPlayback.test.ts` (verified passing in targeted Vitest run, 12/12 files, 79/79 tests).

- satisfied: true

# src/audio/AutoMovieViewerAudio.ts#AutoMovieViewerAudio.playCues

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Each planned start reaches its own source, gain and panner with the planned offset, duration, delay, rate, gain and pan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Planner errors and warnings are returned beside the stop handle, `value` is null when nothing can play, and a Web Audio failure stops the sources already started and is rethrown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The returned stop stops and disconnects each node once; the context and decoded buffers stay the caller's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/audio/AutoMovieViewerAudio.test.ts` calls `AutoMovieViewerAudio.playCues` directly with custom `at` time, playback rate, gain, pan and repeated idempotent `stop()`, alongside `src/internal/playback/playAudioCues.test.ts` (verified passing in targeted Vitest run, 12/12 files, 79/79 tests).

- satisfied: true

# src/audio/AutoMovieViewerAudio.ts#AutoMovieViewerAudio.createSource

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Native loops route through a centered `StereoPannerNode` matching `playAudioCues` equal-power loudness, `elapsed()` returns `-1` (negative) before the first start and after pause, `ISourceRequest.clock` selects the clock domain explicitly (bypassing `nativeLoop` on mismatch), and `OPEN_ONCE_END` (`Number.MAX_VALUE / 2`) is documented as the finite open-ended once-clock sentinel. Verified by `src/audio/AutoMovieViewerAudio.test.ts` and `src/internal/playback/createAudioSource.test.ts` (12/12 files, 79/79 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Both `createAudioSource.ts` (once path) and `renderAudioLoop.ts` (loop path) forward planner errors and planner warnings (such as negative gain or out-of-range pan) to `request.report`, verified by `src/audio/AutoMovieViewerAudio.test.ts` (12/12 files, 79/79 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each `report` branch rechecks `generation` and `disposed` before starting a source, a throwing `report` stops the started source before rethrowing, and `dispose` clears the loop cache and closes the owned compiler in `finally`. Verified by `src/internal/playback/createAudioSource.test.ts` (15/15 tests passing).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/playback/createAudioSource.test.ts` calls `AutoMovieViewerAudio.createSource` with other cue sets, rates, seconds, loop ranges, latencies, a superseded start and a missing asset (12 tests). CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true
