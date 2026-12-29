---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans, bounds pending placements and releases mounts completely.
---

# Playback

A clock selects the second to show. Never change the motion of that second, for example to smooth a seek or cover a late placement.

- Start transport sound first. Set the clock origin when sound begins. Ignore a superseded start, including any failure.
- Without a loop, show the exact interval end and pause. Clamp seeks to the nearest endpoint when out of range. Keep playing through speed, interval and mode changes.
- Allow one asynchronous placement at a time on the inspector playhead. Draw and report its completed second, then place only the newest queued second. Count every seek, restart and loop in `jump` to avoid reporting unplayed frames.
- Advance the canvas mount's completed second only when the producer finishes a frame. Exclude time spent holding a transferred or frozen frame from playback. If restoring a transferred frame fails, restore the camera and second it replaced.
- Pass each planned audio delay, offset, duration and rate to Web Audio unchanged. Derive native loop eligibility and offsets from the compiler's playback plan, never by recomputing cue coverage locally. Report a cue whose asset has no decoded length, and still play the others.
- Validate inputs before changing state. Apply only documented substitutions. On production, drawing, sound or delivery failure, preserve the last valid picture, second, camera and request and report the error. Pause on placement or drawing failure.
- Keep plans and prepared scenes local to the mount or handle. Preserve borrowed objects. Bound audio lookahead. Skip unchanged or inactive picture preparation, audio context creation and diagnostics. Invalidate only changed ranges and compare reverted state with a fresh mount.
- Attempt every cleanup step on release even when an earlier one throws, and dispose of a subject that arrives after its mount was released.

With each clock's injected time, test seeks past both ends, failed placements, superseded starts and changes or release during placement. [Bound pending draws](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) per seek and rate change. Verify complete cleanup.

Compare changed drawings in [matched captures](../../../../../.agents/skills/visual-debugging/comparison.md). Judge sound by ear. Report uninspected changes as unverified.
