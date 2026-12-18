# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

Motion primitive for a strap or rope drawn taut between moving things. It tags the authored ends and route `line`.

It calls no function. The line's shape at each instant follows the things it joins, which the compiler computes; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `line` case yet.
