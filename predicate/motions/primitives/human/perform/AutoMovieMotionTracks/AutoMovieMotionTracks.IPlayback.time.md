# packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.IPlayback.time

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.IPlayback.time

Member of the baked playback that reads one sample. Its implementation, in `packages/motions/src/internal/motion-tracks/hydrateMotionTracks.ts#hydrateMotionTracks`, is a map lookup by the exact second that throws for a second that was not baked.

The stored value is returned as is, so the read performs no calculation.
