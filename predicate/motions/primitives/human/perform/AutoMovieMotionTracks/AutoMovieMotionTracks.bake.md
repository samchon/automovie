# packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.bake

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.bake

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.bake #d7b7dd8 Opened the method, bakeMotionTracks.ts and readHumanVerdictInspection.ts. -->

Playback reader that records a compiled performance at requested film seconds. It returns `packages/motions/src/internal/motion-tracks/bakeMotionTracks.ts#bakeMotionTracks`.

That function reads each performer's `pose` and each named prop from the prepared performance, clones the results, and takes the inspection packet from `packages/motions/src/internal/verdict-inspection/readHumanVerdictInspection.ts#readHumanVerdictInspection`, which reads the same displayed window. Nothing is planned or solved anew.
