# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

Scene recipe joining a prop display to a second performer's response. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/scenePropCueResponse.ts#scenePropCueResponse`, which refuses one actor in both roles and returns a `parallel` composition of the display's `AutoMovieMotionHumanStageFight.propCue` and, synced to its `accent`, `AutoMovieMotionHumanReaction.knockdown`, `AutoMovieMotionHumanGait.walk` or `AutoMovieMotionHumanGroup.reactToCue`. It declares a composition and computes nothing.
