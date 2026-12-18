# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.mule

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.mule

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.mule #5b42769 Opened the member, the PRODUCERS table, the bound producer, both sex profiles and the equid declaration path. -->

The mule entry of the dispatch table points straight at `packages/archetypes/src/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create`.

Calls through it go to `packages/archetypes/src/internal/quadruped-anatomy/createMuleArchetype.ts#createMuleArchetype`: two sex profiles built by `profileMuleRecipe`, then `equine-equipment/createEquidArchetype.ts#createEquidArchetype`. The sex and free dimensions are chosen by `AutoMovieCoreModelCompiler.draw`, the ear and body laws, and the tack and site places that `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` forms along that path, are evaluated by `AutoMovieCoreModelCompiler.derive`, and `AutoMovieCoreModelCompiler.compile` resolves the declared parts, casts and joints.
