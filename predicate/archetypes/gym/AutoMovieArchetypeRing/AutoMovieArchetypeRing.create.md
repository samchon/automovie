# packages/archetypes/src/gym/AutoMovieArchetypeRing.ts#AutoMovieArchetypeRing.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRing.ts#AutoMovieArchetypeRing.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRing.ts#AutoMovieArchetypeRing.create #fe4bf79 Opened create, createRingArchetype and declareRing. -->

A family function for the roped training ring. It declares a platform, four posts, four ropes on each side, the corner tops, the top ropes as bars, the canvas and a mass.

The single call is `packages/archetypes/src/internal/suspended-apparatus/createRingArchetype.ts#createRingArchetype`: `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, then `packages/archetypes/src/internal/suspended-apparatus/declareRing.ts#declareRing`, then `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The platform's side, which adds the apron to the drawn square, is an `AutoMovieCoreModelCompiler.derive` law. Posts stand by corner references on the platform, ropes run between shares of the posts' height, and those shares come from constant levels alone. The compiler resolves every rope's length and direction.
