# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

<!-- @evidenceReview ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond #c6745c5 Opened the method, respond.ts, sceneResponseStill.ts, SCENE_RESPONSE_STILL.ts, sceneResponseLook.ts and SCENE_RESPONSE_LOOK.ts. -->

Scene recipe for a listener's cued answer. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/scene-social/respond.ts#respond`. A still answer appends `internal/scene/sceneResponseStill.ts#sceneResponseStill`, which splits the caller's hold into settling and settled phases for `internal/scene/SCENE_RESPONSE_STILL.ts#SCENE_RESPONSE_STILL`; a look appends `internal/scene/sceneResponseLook.ts#sceneResponseLook` over `internal/scene/SCENE_RESPONSE_LOOK.ts#SCENE_RESPONSE_LOOK`, with a nod from `AutoMovieMotionHumanEveryday.gesture` when asked. The gaze and settling are computed by the motion compiler.
