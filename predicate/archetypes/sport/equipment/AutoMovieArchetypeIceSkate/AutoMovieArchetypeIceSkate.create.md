# packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create #27316e9 Opened the function, createIceSkateArchetype, declareIceSkate, ICE_SKATE_GEOMETRY, ICE_SKATE_FIT, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A hockey skate is declared as a boot, an ankle shell, two holders and one steel runner, with sites for the foot, the blade and its two edges, and a mass. It states no motion. The return type is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createIceSkateArchetype.ts#createIceSkateArchetype`. Followed to the end:

- The typical mass range goes through `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand` into `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/archetypes/src/internal/sport-implements/declareIceSkate.ts#declareIceSkate` builds the declaration from the constant outer dimensions and foot chart. Halves, thirds and fifths taken of those constants are the only arithmetic. Holder positions are shares along the runner that the compiler places.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` make the object returned.

Alignment of the parts, the origin under the runner and the mass properties are resolved by the model compiler.
