# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll #7f4579a Read the method, tumble, STOOD_POSTURE and HUMAN_ROLL_TUCK. -->

Motion primitive. It declares a roll over the back that returns to standing: a transverse tumble of one turn, negative when `backward`, with the given instants and the tuck posture, `packages/motions/src/internal/base/STOOD_POSTURE.ts#STOOD_POSTURE` with the joints of `packages/motions/src/internal/floor-support/travel/HUMAN_ROLL_TUCK.ts#HUMAN_ROLL_TUCK`. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble`. The floor trajectory and supports of the roll are the motion compiler's. The result is `IAutoMovieMotionHumanPartTumble`; `prepareHumanOperand` has no `tumble` service yet, so a roll waits for it.
