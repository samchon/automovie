---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans and releases a mount completely.
---

# Playback

A clock selects the second to show. Never change the motion of that second, for example to smooth a seek or cover a late placement. Move an out-of-range seek to the nearest end, take any positive speed, and keep playing through a change of speed, interval or mode.

- **Transport:** start sound first and anchor the origin once it sounds. Drop a start that a later action superseded, including its failure. Commit a second only after the producer has placed it. Without a loop, show the interval end exactly, then pause.
- **Inspector playhead:** placement is asynchronous, so keep one pending, then place the newest second. Draw and report the second that was placed, never the playhead's current one. Count every seek, restart and loop in `jump`, because an uncounted move reports frames that were never played.
- **Canvas mount:** advance the completed second only when the producer completes a frame. Never play the time a transferred or frozen frame was held. When restoring a transferred frame fails, put back the camera and second it replaced.
- **Audio:** pass each planned delay, offset, duration and rate to Web Audio unchanged. Report a cue whose asset has no decoded length, and still play the others.
- **Failure:** when placement or drawing fails, keep the previous second, pause and report the error.
- **Release:** attempt every cleanup step even when an earlier one throws. Dispose a subject that arrives after its mount was released.

Test each clock through its injected time: the exact end, seeks past both ends, a change during a pending placement, a failed placement, a superseded start and a release at each of these moments. Compare a changed drawing with the capture of the same subject and request, and judge changed sound by listening.
