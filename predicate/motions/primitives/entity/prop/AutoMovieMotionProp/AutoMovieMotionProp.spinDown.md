# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

Motion primitive for a coin or disc spinning down on its rim. It declares a `disc` body released at its authored contact point with an identity attitude, over the surface.

It calls nothing. The wobble, rising rate and flat rest are computed by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no case for this `rigid` movement yet.
