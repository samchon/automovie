# packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence ../../../../../packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

<!-- @evidenceReview ../../../../../packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate #f504a3a Read the function and its preparation in full. -->

Motion primitive. `operate` returns a prepared-action result and delegates to `packages/motions/src/internal/affordance/prepareHumanOperation.ts#prepareHumanOperation`. That preparation branches to the insertion declaration for an `insert` mechanism; otherwise it declares the mechanism's surface and type, the operating clock and one `gripDrive` operand with the optional balance request. It solves no reach, force or mechanism motion; the compiler does.
