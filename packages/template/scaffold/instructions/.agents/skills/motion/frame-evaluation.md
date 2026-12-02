# Frame evaluation

Use the installed engine and renderer to map film time to frame schedules, trims, transitions and shot-local time.

## Output time and performance

Keep output frame, output time, shot-local time and simulation time distinct [clocks](laws/time.md#clocks). Give each shot in a transition its own local time and evaluated state.

Schedule participants, camera and sound from the same resolved events. Give fixed times a source in the commission, screenplay or composed edit. Keep other placements relative to resolved events. A contact or interruption can fall between output frames. Keep the event's time and sample on either side when verifying the join.

Derive travel time from the performed steps. If an action at the studied pace leaves unaccounted time before a fixed cue, revisit [the beat's timing](../contracts/story/principles/screenplay.md#performance-timing). Preserve authored waits and speed changes.

Verify the first and last frames and both sides of cuts and trims against the plan.

## Sampling

Sample the film's resolved schedule at output time under [pose by time](laws/law-design.md#pose-by-time). Give picture and control channels the same resolved schedule and evaluated state. Follow [deterministic evaluation](../contracts/development/behaviors.md#deterministic-evaluation) for production behavior.

Before enabling seeks, retries or split renders, identify any state that code outside motion carries between frames. Recreate it from a defined initial state or read the result through supported playback. Prepare any motion that depends on earlier frames.

## Verification

At matched times, compare pose, transforms, contacts and stills after sequential capture, restart and promised seeks or splits. Cover settling and cuts. Use [tests](../development/testing.md) and [still comparison](../visual-debugging/comparison.md). Report unsupported paths.
