# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.pony

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.pony

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.pony #423e2c5 Opened the member, the PRODUCERS table, the pony producer and profile and the equid declaration path. -->

The pony member is the function `AutoMovieArchetypePony.create`, placed in `PRODUCERS` with nothing around it.

It leads to `packages/archetypes/src/internal/quadruped-anatomy/createPonyArchetype.ts#createPonyArchetype`, which lists one profile per measured breed through `profilePonyRecipe.ts#profilePonyRecipe`; the bone fractions of those profiles are laws of `equine-body-placement/lengthsEquineIndices.ts#lengthsEquineIndices`. `equine-equipment/createEquidArchetype.ts#createEquidArchetype` lets `AutoMovieCoreModelCompiler.draw` pick an unnamed breed and builds the declaration. Its laws, some stated through `model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` by the tack, site and placement code, are what `AutoMovieCoreModelCompiler.derive` computes before `AutoMovieCoreModelCompiler.compile` builds the model.
