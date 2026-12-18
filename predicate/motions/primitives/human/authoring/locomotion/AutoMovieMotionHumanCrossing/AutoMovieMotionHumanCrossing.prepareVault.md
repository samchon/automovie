# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault #36343af Read the method, declareStepVault and STOOD_POSTURE. -->

Motion primitive. It declares a step vault as an `IAutoMovieMotionHumanTimedOperation`: a `support` part and a clock of four phases whose lengths are the stretches between that part's events. It calls `packages/motions/src/internal/terrain/declareStepVault.ts#declareStepVault`, which writes the palm, foot and exit contacts as proportional frame targets with fixed shares and ends standing with the stored `STOOD_POSTURE`. The compiler's `baseSupport` service prepares the support. The phase lengths are not served: `timeHumanOperation` has no case for `support`, so it refuses each length with "no law that times". The vault cannot be timed from itself until the compiler gains that law.
