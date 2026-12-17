---
name: playback
description: Maps wall time to the film second the producer placed, schedules audio from it and releases a mount completely.
---

# Playback

The viewer shows a film second that the producer placed. Wall time only chooses which second to place.

## Map wall time to film time

- Read wall time through an injectable clock, so a test sets every instant.
- While playing, derive the second from the play origin: origin + (now − wall at origin) × rate. Snap it down to the frame grid, and show the end of the interval exactly, then pause there.
- Commit a second only after the producer has placed it. When placement throws, keep the previous second, record the message and pause.
- Pause before changing the speed, the interval or the second. Accept only listed speeds, and refuse an address outside the available range instead of clamping it.

## Schedule audio from the same instant

Plan each cue from the film second and the rate. Delay a future cue by its distance over the rate. Enter a sounding cue at its offset plus the elapsed time times its own rate, and shorten what remains by the rate. Skip a cue that has ended. Report a cue whose asset has no decoded length, and still play the admitted cues.

## Release once

- Make every stop and release function idempotent.
- Attempt every cleanup step even when an earlier one throws.
- When restoring a transferred frame fails, put back the camera and second it replaced.
- Publish a completed frame only to a canvas that asked for it; an unobserved canvas costs nothing.

## Verify

Drive the injected clock through start, mid-frame, the exact interval end, a failed placement and seeks at both range ends. Compare the displayed frame with the capture of the same subject and request under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md).
