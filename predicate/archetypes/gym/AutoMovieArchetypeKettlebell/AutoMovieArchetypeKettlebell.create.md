# packages/archetypes/src/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create #3e3df8d Opened create, createKettlebellArchetype, declareKettlebell and the archetype compile path. -->

An archetype family: it declares a competition kettlebell as a spherical body, a level handle, two horns, the floor connection, the handle's `grip` and a steel mass, and returns the compiled construction.

`create` calls only `packages/archetypes/src/internal/load-models/createKettlebellArchetype.ts#createKettlebellArchetype`, which draws height, body diameter, handle thickness and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), then compiles what `packages/archetypes/src/internal/load-models/declareKettlebell.ts#declareKettlebell` declares through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and so the model compiler.

The handle's height under the top and how far its ends pass the window are no longer added up here: each anchor states an `offset` and a `reach` of the handle's radius, and the compiler places the handle, the horns and the grip from them. A diameter becomes a radius, and the radius takes a side or turns downward, as a law `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes from the values for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The only arithmetic left in the declaration halves the constant window toward each side. Meshes, mass properties and the grip frame are the compiler's.
