# packages/motions/src/primitives/entity/animal/AutoMovieMotionAnimalDraft.ts#AutoMovieMotionAnimalDraft.prepare

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionAnimalDraft.ts#AutoMovieMotionAnimalDraft.prepare

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionAnimalDraft.ts#AutoMovieMotionAnimalDraft.prepare #6bd2d31 Opened AutoMovieMotionAnimalDraft.ts and prepareMovements.ts. -->

Motion primitive combining a walking draft animal with its cart. It returns an `IAutoMovieMotionMovementVehicle` whose guide follows a `leader`, the animal's authored legged movement, at the cart's hitch site.

It calls nothing; the name `prepare` computes no hitch pose. The animal's gait and the drawn cart are the Motion compiler's: `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `vehicle` movements today, so the cart and the `legged` leader inside it have no serving path yet.
