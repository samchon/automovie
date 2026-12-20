---
name: playback
description: Connects viewer clocks and audio output to compiler playback plans and releases a mount completely.
---

# Playback

Send elapsed wall time, the selected interval, speed and user actions to the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). Display the second the producer actually placed. The rules below describe observable behavior. Keep frame selection, cut mapping and cue arithmetic inside the SDK.

## Choose the clock

Three clocks map wall time under different rules. Apply only the section of the clock you change.

| Clock | Plays | Seconds placed | Out-of-range seek |
| --- | --- | --- | --- |
| [Transport](#transport) | A review interval with optional sound | Frame grid and the exact interval end | Refused |
| [Inspector playhead](#inspector-playhead) | The inspector's subject, without sound | Continuous, and the exact subject end | Clamped |
| [Canvas mount](#canvas-mount) | A host's frame producer, without an end | Continuous | Refused below zero |

Read wall time through the host's clock or frame callback, so a test sets every instant.

### Transport

- Send the play origin and elapsed time to the transport reader. Check that its sample rounds down to the presentation grid without preceding the origin. Show the interval end exactly, then pause.
- Start sound first and anchor the origin once it sounds. Drop a start that a later action superseded, including its failure.
- Commit a second only after the producer has placed it. When placement throws, keep the previous second, record the message, stay paused and rethrow.
- Refuse an unlisted speed or an out-of-range second or interval before pausing. Pause before applying an accepted one.

### Inspector playhead

- Request continuous time with the current rate. A seek or rate change leaves playback running.
- Count every seek to another second and every restart in `jump`. The diagnostic log joins samples with equal counts into one span, so an uncounted move reports frames that were never played.
- The playhead holds the requested second, and placement is asynchronous. Keep one placement pending, then place the newest second. Draw and report with the second that was placed, never the playhead's current one.
- When placement or drawing fails, pause and report the error. The playhead keeps the requested second.

### Canvas mount

- Advance the completed second only when the producer completes a frame. An idle or guide redraw keeps it.
- Rebase wall time when a transferred frame is restored and when the last freeze is released, so held time is never played.
- When restoring a transferred frame fails, put back the camera and second it replaced.
- Publish a completed frame only to a canvas that asked for it.

## Schedule audio from the same instant

Use the audio plan published for the displayed instant and transport rate. Verify these relationships at the Web Audio boundary.

- A future cue's delay equals its distance over the transport rate.
- A sounding cue starts at its offset plus elapsed film time times its own rate. Its remaining wall duration equals remaining film duration divided by transport rate. Ended cues produce no start.
- The source rate equals cue rate times transport rate. Web Audio's `start` receives duration in source seconds, equal to wall duration times that product.
- Report a cue whose asset has no decoded length, and still play the admitted cues.

## Release once

- Run each returned stop, release or dispose operation at most once.
- Attempt every cleanup step even when an earlier one throws, then throw the collected failures.
- Dispose a subject that arrives after its mount was released, and draw nothing from a placement that settles after release.

## Verify

Drive the changed clock through its injected time:

- Transport: start, mid-frame, an origin off the grid, the exact interval end, a failed placement, a superseded start and seeks at both range ends.
- Inspector playhead: elapsed frames, the exact end, a restart, clamped seeks, a seek during a pending placement and a release during one.
- Canvas mount: completion, a refused or failed restore, nested freezes and release while frozen.

Compare the displayed frame with the capture of the same subject and request under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md). Judge changed sound by listening.
