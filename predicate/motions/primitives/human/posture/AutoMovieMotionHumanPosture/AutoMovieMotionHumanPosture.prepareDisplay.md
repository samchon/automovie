# packages/motions/src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

## @evidence ../../../../../../packages/motions/src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

Posture reader. It returns a function from `IAutoMovieMotionHumanPosture` to the displayed `IAutoMoviePose`. The method forwards to `packages/motions/src/internal/body-kinematics/prepareDisplayHumanPosture.ts#prepareDisplayHumanPosture`.

That kernel is the compiler's posture display: it resolves joints and limb goals with `packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture.ts#prepareResolveHumanPosture`, clamps to the body's range and refits planted limbs with `packages/motions/src/internal/body-kinematics/prepareRefitHumanPosture.ts#prepareRefitHumanPosture`. The method computes nothing.
