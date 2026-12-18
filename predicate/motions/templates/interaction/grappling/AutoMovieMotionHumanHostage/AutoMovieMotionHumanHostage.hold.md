# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold #618892f Read the template and playHostageHold in full. -->

Motion template. `hold` returns a prepared-action result from `packages/motions/src/internal/hostage/playHostageHold.ts#playHostageHold`, which declares a free forearm and optional weapon point kept on the partner, a carried prop and, when a backward distance is given, a `backpedal` Step locomotion. The quarter-turn hand offset is a fixed quaternion and the 3 s default hold is authored; the compiler computes reaching, tracking and steps.
