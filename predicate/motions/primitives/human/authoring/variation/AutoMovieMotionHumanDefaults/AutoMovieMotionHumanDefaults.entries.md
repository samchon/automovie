# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.entries

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.entries

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.entries #80bc5e7 Opened the method and defaultsValue.ts. -->

Motion primitive data read. It returns a `structuredClone` of the shared default table with each entry's unit, basis and scaling. The method computes nothing from a body or load; that scaling is done per occurrence by the compiler in `packages/motions/src/internal/defaults/defaultsValue.ts#defaultsValue`.
