# Schedule Web Audio

Pass the planned delay, offset, duration and rate to Web Audio unchanged for on-time starts.

Bound lookahead for live scheduling. Preserve immediate scheduling when callers omit lookahead or request an infinite window, including for offline playback.

If a deferred start is late, skip the elapsed audio at the planned rate. Play only the remainder, or skip the cue if it has ended.

Use the compiler's playback plan to determine native loop eligibility and offsets. Never recompute cue coverage locally.

Report each cue whose asset lacks a decoded length. Continue playing the other cues.
