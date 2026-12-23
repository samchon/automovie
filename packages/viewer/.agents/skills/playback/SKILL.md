---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans and releases a mount completely.
---

# Playback

Send the transport's and the inspector playhead's elapsed wall time, selected interval, speed and play state to the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). A clock selects the second to show. Never change the motion of that second, for example to smooth a seek or cover a late placement.

## Choose the clock

Apply only the section of the clock you change.

| Clock | Plays | Seconds placed | Out-of-range seek |
| --- | --- | --- | --- |
| [Transport](#transport) | A review interval with optional sound | Frame grid and the exact interval end | Refused |
| [Inspector playhead](#inspector-playhead) | The inspector's subject, without sound | Continuous, and the exact subject end | Clamped |
| [Canvas mount](#canvas-mount) | A host's frame producer, without an end | Continuous | Refused below zero |

Read wall time through the host's clock or frame callback, so a test sets every instant.

### Transport

- Send the play origin and elapsed time to the SDK's film playback reader. Show the interval end exactly, then pause.
- Start sound first and anchor the origin once it sounds. Drop a start that a later action superseded, including its failure.
- Commit a second only after the producer has placed it. When placement throws, keep the previous second, record the message, stay paused and rethrow.
- Refuse an unlisted speed or an out-of-range second or interval before pausing. Pause before applying an accepted one.

### Inspector playhead

- Request continuous time with the current rate. A seek or rate change leaves playback running.
- Count every seek to another second and every restart in `jump`. The diagnostic log joins samples with equal counts into one span, so an uncounted move reports frames that were never played.
- The playhead holds the requested second, and placement is asynchronous. Keep one placement pending, then place the newest second. Draw and report with the second that was placed, never the playhead's current one.
- When placement or drawing fails, pause and report the error.

### Canvas mount

- Advance the completed second only when the producer completes a frame. An idle or guide redraw keeps it.
- Rebase wall time when a transferred frame is restored and when the last freeze is released, so held time is never played.
- When restoring a transferred frame fails, put back the camera and second it replaced.
- Publish a completed frame only to a canvas that asked for it.

## Schedule audio from the same instant

- Use the audio plan published for the displayed instant and transport rate. Pass each planned delay, offset, duration and rate to Web Audio unchanged.
- Report a cue whose asset has no decoded length, and still play the admitted cues.

## Release once

- Run each returned stop, release or dispose operation at most once.
- Attempt every cleanup step even when an earlier one throws, then throw the collected failures.
- Dispose a subject that arrives after its mount was released, and draw nothing from a placement that settles after release.

## Verify

Drive the changed clock through its injected time. Cover at least these cases:

- Transport: start, mid-frame, an origin off the grid whose sample rounds down to the presentation grid without preceding the origin, the exact interval end, a failed placement, a superseded start and seeks at both range ends.
- Inspector playhead: elapsed frames, the exact end, a restart, clamped seeks, a seek during a pending placement and a release during one.
- Canvas mount: completion, a refused or failed restore, nested freezes and release while frozen.

Compare the displayed frame with the capture of the same subject and request under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md). Judge changed sound by listening.
