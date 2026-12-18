# packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

## @evidence ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

Motion template. It composes a level walk through wind, water, snow, sand or mud. It calls `packages/motions/src/internal/terrain/performMediumWalk.ts#performMediumWalk`, which declares the clocked walk with `AutoMovieMotionHumanStep.prepareLocomote`, names the end `arrived` and states the `MEDIUM_WALK_CUTS` and `TRAVERSE_YIELDS` tables. How a medium slows or lifts the steps is computed by the `stepLocomote` service.
