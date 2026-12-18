# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed #654bb3b Opened the method, declareCrossedArms.ts to the end and reachBoth.ts. -->

Motion primitive for folded arms. It returns the declaration `IAutoMovieMotionHumanPartReachBoth` from `packages/motions/src/internal/reach/declareCrossedArms.ts#declareCrossedArms`, whose nested `arm` helper writes one side's record: a palm on the other upper arm at a fixed share (0.5 left, 1 right, provisional), the right forearm resting on the left, both elbows on the `folded` preset and the caller's fold, part and return instants. All of it is literal or passed through.

The compiler computes the reach in `packages/motions/src/internal/reach/reachBoth.ts#reachBoth`: it finds which arm rides the other and prepares each arm in that order.
