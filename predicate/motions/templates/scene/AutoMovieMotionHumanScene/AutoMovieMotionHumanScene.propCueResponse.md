# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

<!-- @evidenceReview ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse #81b7897 Opened the method and scenePropCueResponse.ts. -->

Scene recipe joining a prop display to a second performer's response. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/scenePropCueResponse.ts#scenePropCueResponse`, which refuses one actor in both roles and returns a `parallel` composition of the display's `AutoMovieMotionHumanStageFight.propCue` and, synced to its `accent`, `AutoMovieMotionHumanReaction.knockdown`, `AutoMovieMotionHumanGait.walk` or `AutoMovieMotionHumanGroup.reactToCue`. It declares a composition and computes nothing.
