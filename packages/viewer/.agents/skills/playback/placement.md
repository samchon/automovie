# Present completed frames

Request the animation at the chosen second, including on a first seek into a hold. Preserve the sampled target frame and attachment until the authored release. Never advance a simulation from an earlier frame or interpolate across a missing target. Surface the finding and follow [failure recovery](lifecycle.md#failure-recovery).

## Inspector playhead

- Preserve the playhead's playing or paused state on a seek.
- Clamp seeks to the playback interval while playing and to the full subject duration while paused.

- Allow only one asynchronous placement at a time.
- Draw and report the completed second, then place only the newest queued second.
- Discard completions after release.

Discard unfinished trail samples and refined pictures when the request changes, the playhead jumps or playback starts or stops.

Increment `jump` once for each seek to a different second, each restart and each clock advance that wraps once or more.

## Canvas mount

Advance the completed second only when the producer finishes a frame. Exclude time spent holding a transferred or frozen frame from playback.

If restoring a transferred frame fails, restore the previous camera and second.
