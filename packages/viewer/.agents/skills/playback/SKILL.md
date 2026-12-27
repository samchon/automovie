---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans and releases a mount completely.
---

# Playback

A clock selects the second to show. Never change the motion of that second, for example to smooth a seek or cover a late placement.

- Start transport sound first and anchor the origin once it sounds. Drop a start that a later action superseded, including its failure. Without a loop, show the interval end exactly, then pause. Move an out-of-range seek to the nearest end, and keep playing through a change of speed, interval or mode.
- Keep one pending asynchronous placement on the inspector playhead, then place the newest second. Draw and report the placed second, never the playhead's current one. Count every seek, restart and loop in `jump`, because an uncounted move reports frames that were never played.
- Advance the canvas mount's completed second only when the producer completes a frame. Never play the time a transferred or frozen frame was held. When restoring a transferred frame fails, put back the camera and second it replaced.
- Pass each planned audio delay, offset, duration and rate to Web Audio unchanged. Report a cue whose asset has no decoded length, and still play the others.
- When placement or drawing fails, keep the previous second, pause and report the error.
- Attempt every cleanup step on [release](../contracts/clauses.md#release-and-isolation) even when an earlier one throws, and dispose of a subject that arrives after its mount was released.

Test each clock through its injected time: seeks past both ends, a failed placement, a superseded start, and a change and a release during a pending placement. Compare a changed drawing with the capture of the same subject, and judge changed sound by listening.
