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

Unproven through the public SDK: `src/internal/playback/planAudioPlayback.test.ts` calls the internal helper, not this member (it varies speeds, missing and changed assets, expired and future cues; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerAudio.planPlayback` on unrelated inputs.

- satisfied: false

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

Unproven through the public SDK: `src/internal/playback/playAudioCues.test.ts` calls the internal helper, not this member (it drives one case of start parameters and a repeated stop; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerAudio.playCues` on unrelated inputs.

- satisfied: false

# src/audio/AutoMovieViewerAudio.ts#AutoMovieViewerAudio.createSource

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Broken in the committed source. (1) `src/internal/playback/createAudioSource.ts:72` connects a native loop straight to the destination, while every other path goes through a StereoPannerNode: a mono cue at pan 0 loops about 3 dB louder than it plays once. (2) `:156-157` `elapsed` returns `currentTime - latency - 0` before the first start, although `IAudio.elapsed` promises a negative value before it sounds. (3) `:137` and `renderAudioLoop.ts:28` take the clock domain from the first cue, so cue order decides which `film` or `production` cues are refused. (4) `:138` ends the once-clock at `Number.MAX_VALUE / 2` with no stated origin. Repair: route every path through the panner, return a negative value until a start, take the domain from the caller and state the constant. An uncommitted change in the working tree addresses (1); judge again after it lands.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`createAudioSource.ts:148` and `renderAudioLoop.ts:39` report only errors, so the planner's warnings for a silenced gain or a clamped pan reach nobody. Repair: report `warnings` too.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

In the committed source a `report` listener that calls `pause` or `dispose` still gets a source started after it (`createAudioSource.ts:93-129`), a throwing listener leaves the started sources running (`:148`), and `dispose` skips closing the compiler when the active stop throws (`:40-46`). Repair: check the generation after each report, stop on a throw and close in `finally`. An uncommitted change in the working tree does this; judge again after it lands.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/playback/createAudioSource.test.ts` calls `AutoMovieViewerAudio.createSource` with other cue sets, rates, seconds, loop ranges, latencies, a superseded start and a missing asset (12 tests). CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true
