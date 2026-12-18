# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet #a202d91 Read the function and declareHumanReachMeet. -->

Motion primitive. It states two hands coming together at a site in front of the body, returned as a `reachBoth` part built by `packages/motions/src/internal/reach/declareHumanReachMeet.ts#declareHumanReachMeet`: the left hand is framed on the site facing inward (or laid on it for a clasp) and the right is set against the left hand's matching surface, held from the contact instant to any release. The values are fixed frames and site names; placing them on the body is the compiler's `reachBoth` service.
