# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing #b3222f0 Read the method and apparatusRopeSwing. -->

Motion template for letting go of a swinging rope. `packages/motions/src/internal/apparatus/apparatusRopeSwing.ts#apparatusRopeSwing` declares a released `AutoMovieMotionHumanBase.swing` about the anchor, an `AutoMovieMotionHumanFlight.arc` whose launch carries the swing's velocity, and `AutoMovieMotionHumanFlight.land` with both feet. The swing lasts to the authored release, the flight takes its operation's time and settlement ends at the authored second. The declarations are composed by `AutoMovieMotionCompiler.human`; the compiler computes the pendulum, the trajectory and the landing.
