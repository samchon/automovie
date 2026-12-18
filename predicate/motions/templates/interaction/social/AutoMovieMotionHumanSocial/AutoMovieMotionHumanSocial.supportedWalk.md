# packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

## @evidence ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk #ae9c559 Read the template, its playing function and the shared walk performance in full. -->

Motion template. `supportedWalk` returns a prepared-action result from `packages/motions/src/internal/coupled-choreography/playSupportedWalk.ts#playSupportedWalk`: both arms are declared over the helpers' necks with Reach, and `packages/motions/src/internal/coupled-choreography/performSupportWalk.ts#performSupportWalk` adds the shared drape and walk phases and a straight 0.82 m/s locomotion declaration. Drape targets come from `packages/motions/src/internal/coupled-choreography/supportWalkDrape.ts#supportWalkDrape`; steps and arm solving are compiled.
