# Present completed frames

## Inspector playhead

Preserve the playhead's playing or paused state on a seek. Clamp seeks to the playback interval while playing and to the full subject duration while paused.

Allow only one asynchronous placement at a time. Draw and report the completed second, then place only the newest queued second. Discard completions after release.

Discard unfinished trail samples and refined pictures when the request changes, the playhead jumps or playback starts or stops.

Increment `jump` for each seek to a different second and each restart so diagnostics exclude unplayed frames. Count a clock advance that wraps once or more as one jump.

## Canvas mount

Advance the completed second only when the producer finishes a frame. Exclude time spent holding a transferred or frozen frame from playback.

If restoring a transferred frame fails, restore the previous camera and second.
