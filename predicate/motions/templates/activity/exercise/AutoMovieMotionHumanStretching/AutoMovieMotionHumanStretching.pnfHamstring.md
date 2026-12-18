# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring #94c2c9f Read the method, contractRelax, keyJoints and AutoMovieMotionHumanPose.keys. -->

Motion template for the contract-relax hamstring stretch. `packages/motions/src/internal/stretching/contractRelax.ts#contractRelax` declares six authored phases and one limb operand: `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys` in the entry frame, holding the straight leg at the initial and then the relaxed hip angle through `packages/motions/src/internal/layered-action/keyJoints.ts#keyJoints`. It returns the prepared result of `performLayered`; the partner acts on the emitted cues and the compiler moves the leg.
