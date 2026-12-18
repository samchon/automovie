# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull #48fbae7 Read the method, aquaticDoubleScull and AutoMovieMotionHumanAquaticCrew.prepareScull. -->

Motion template for a two-rower crew. `packages/motions/src/internal/aquatic/aquaticDoubleScull.ts#aquaticDoubleScull` takes each rower's operations from `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull` and adds three cue declarations read from the hull: this stroke's catch and extraction and the next catch. It returns those declarations and computes no pose or time; the hull's drive and the compiler set them.
