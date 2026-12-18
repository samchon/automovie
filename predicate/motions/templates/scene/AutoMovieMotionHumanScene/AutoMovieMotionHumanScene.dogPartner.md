# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.dogPartner

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.dogPartner

<!-- @evidenceReview ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.dogPartner #53e6891 Opened the method and sceneCanine.ts. -->

Scene recipe for greeting a dog. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/sceneCanine.ts#sceneCanine`, which names the dog's site as a prop target and appends `AutoMovieMotionHumanGait.approach` synced to the cue, then an `AutoMovieMotionHumanTouch.touch` pat when asked. It computes nothing; the path to the live site is the compiler's.
