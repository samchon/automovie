# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull #24a1915 Read the function, aquaticCrewRower and the two lean constants in full. -->

This Motion primitive declares the contacts of the bow and stroke rowers of a double scull. It calls `packages/motions/src/internal/aquatic-crew/aquaticCrewRower.ts#aquaticCrewRower` once per station and returns both records.

Each record is a seated `ride` base on the rower's seat with the feet on the stretchers, three `trunkLean` operations that move between a catch lean and a finish layback over the stroke, and a `gripOn` for each handle at the start. The angles `packages/motions/src/internal/aquatic-crew/SCULL_CATCH_LEAN.ts#SCULL_CATCH_LEAN` and `packages/motions/src/internal/aquatic-crew/SCULL_FINISH_LEAN.ts#SCULL_FINISH_LEAN` are 29 and 13 degrees, which their files call staging estimates and not measurements. No pose is computed here; the compiler fits the seat, legs and arms.
