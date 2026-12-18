# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote #d0401ec Read the whole method. -->

Motion primitive declaring a clock length from a locomotion. It returns an operation length that refers to the given `stepLocomote` and, if wanted, its bounding events. Nothing is called or computed; the motion compiler times the phase when it solves that locomotion, in `timeHumanOperation`'s `stepLocomote` branch (`timeHumanLocomotion`).
