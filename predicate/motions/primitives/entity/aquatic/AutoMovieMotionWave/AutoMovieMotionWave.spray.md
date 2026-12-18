# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

Motion primitive for a placed water patch advancing from a cue with its spray. It tags the authored patch `fluid`.

No function is called. Advancing the water and its droplets is compiler work, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses a `fluid` movement so far.
