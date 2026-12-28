---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans, bounds pending placements and releases mounts completely.
---

# Playback

A clock selects the second to show. Never change the motion of that second, for example to smooth a seek or cover a late placement.

- Start transport sound first. Set the clock origin when sound begins. Ignore a superseded start, including any failure.
- Without a loop, show the exact interval end and pause. Clamp seeks to the nearest endpoint when out of range. Keep playing through speed, interval and mode changes.
- Allow at most one pending asynchronous placement on the inspector playhead, then place the newest second. Draw and report the placed second, never the playhead's current one. Count every seek, restart and loop in `jump` to avoid reporting unplayed frames.
- Advance the canvas mount's completed second only when the producer finishes a frame. Exclude time spent holding a transferred or frozen frame from playback. If restoring a transferred frame fails, restore the camera and second it replaced.
- Pass each planned audio delay, offset, duration and rate to Web Audio unchanged. Derive native loop eligibility and offsets from the compiler's playback plan, never by recomputing cue coverage locally. Report a cue whose asset has no decoded length, and still play the others.
- When placement or drawing fails, keep the previous second, pause and report the error.
- Attempt every cleanup step on [release](../contracts/clauses.md#release-and-isolation) even when an earlier one throws, and dispose of a subject that arrives after its mount was released.

Use each clock's injected time with [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) to verify seeks past both ends, failed placements, superseded starts, changes and releases during pending placement, bounded pending draws per seek or rate change and complete cleanup. Compare changed drawings with captures of the same subject under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md) and judge changed sound by ear, or report both as unverified.
