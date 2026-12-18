# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face #f59a110 Read the function and prepareHumanReachFace. -->

Motion primitive. It returns a `reachFace` part naming the hand, the face region, the kind of contact, any prop and the instants. Nothing is computed here. Where the hand meets the face, the head's share and the arm are computed by `packages/motions/src/internal/held-prop/prepareHumanReachFace.ts#prepareHumanReachFace`.
