# packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk #8247960 Read the template, its playing function and its hold table in full. -->

Motion template. `supportingWalk` returns a prepared-action result from `packages/motions/src/internal/coupled-choreography/playSupportingWalk.ts#playSupportingWalk`, which links the helper to the helped person with the wrist grip and back bear of `packages/motions/src/internal/coupled-choreography/supportWalkHolds.ts#supportWalkHolds` and then walks through `packages/motions/src/internal/coupled-choreography/performSupportWalk.ts#performSupportWalk`. Sides are chosen from the parameter; no contact or gait is calculated.
