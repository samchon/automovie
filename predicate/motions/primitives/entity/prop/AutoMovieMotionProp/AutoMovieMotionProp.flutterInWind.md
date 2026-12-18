# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

Motion primitive for a sheet falling through the shot's wind. It takes the still-air declaration and adds the authored wind.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter`, which builds a declaration. Wind loads and gusts on the falling plate are computed by the compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` service yet.
