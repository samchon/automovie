# packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.point

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.point

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.point #d3e0b3b Opened the function and the Core point reader it prepares. -->

A frame's local point in its parent space.

It renames the frame's translation and rotation to a pose record, asks `@automovie/core#AutoMovieCoreRigidTransform.preparePoint` for the mapping and applies it to the point. Core computes the rotated and shifted coordinates.
