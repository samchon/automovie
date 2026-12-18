# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly #9b59c28 Read the method and aquaticSwim. -->

Motion template for butterfly in place. It calls `aquaticSwim` with stroke `butterfly`, the water height and the cycle count, without manner, so the cadence does not change with tempo. The phase takes the swim operation's own time and another swim may enter from `relax`. Cycle length and kicks are computed by the compiler.
