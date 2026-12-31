# Manage a playback mount

Keep plans and prepared scenes local to their mount or handle. Invalidate only changed ranges.

Skip picture preparation, audio context creation and diagnostics for unchanged or inactive inputs.

## Failure recovery

Validate inputs before changing state. Apply only documented substitutions.

On production, drawing, sound or delivery failure, report the error and preserve the last valid picture, second, camera and request. Pause on placement or drawing failure.

## Release

Preserve borrowed objects. Attempt every cleanup step even if an earlier step throws. Dispose of a subject that arrives after its mount was released.
