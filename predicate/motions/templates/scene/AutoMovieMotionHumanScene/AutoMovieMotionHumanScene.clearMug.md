# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.clearMug

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.clearMug

Scene recipe for taking a mug away. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/scene-household/clearMug.ts#clearMug`, which appends `AutoMovieMotionHumanHandling.pickUp`, an optional `AutoMovieMotionHumanGait.walk` and the `putDownPlaying` of parameters chosen by `internal/scene/scene-household/deposit.ts#deposit`, a socket or a world mark. It states a chain of templates and computes nothing.
