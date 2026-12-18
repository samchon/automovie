# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressFacing

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressFacing

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressFacing #8a3b63d Read the function in full. -->

This Motion primitive declares the frame of a hand that presses a site, for use as a palm target of an arm reach. It returns an `IAutoMovieMotionFrameTargetAimed`: aimed at the site, toward a point one unit up the site's own Y axis, with its roll taken from the performer's root or from the named subject's root.

It calls no function and reads no posture. The frame is only a description, resolved live by the compiler's frame services when a reach goal that names it is prepared.
