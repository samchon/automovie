# packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.hydrate

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.hydrate

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.hydrate #ecf7d92 Opened the method and hydrateMotionTracks.ts. -->

Playback reader over baked samples. It calls `packages/motions/src/internal/motion-tracks/hydrateMotionTracks.ts#hydrateMotionTracks`, which indexes the samples by their exact second, refuses a duplicate second and returns the packet with a lookup.

It only rearranges data the compiler's film already produced; no sample is interpolated or recomputed.
