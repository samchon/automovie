# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

<!-- @evidenceReview ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack #27747c8 Opened the method and sceneLookBack.ts. -->

Scene recipe for looking back. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/sceneLookBack.ts#sceneLookBack`. By the caller's choice it appends a planted `AutoMovieMotionHumanEveryday.look`, a head-only look overlaid on a `walk` or `run`, or a turning walk under a look followed by a settled look, each synced to the trigger when given. It chooses among templates and computes nothing; gaze and gait are computed by the compiler.
