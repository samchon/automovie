# packages/archetypes/src/props/household/AutoMovieArchetypeCandle.ts#AutoMovieArchetypeCandle.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCandle.ts#AutoMovieArchetypeCandle.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCandle.ts#AutoMovieArchetypeCandle.create #6bc4a4b Opened the public file, createCandleArchetype, drawLight, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a taper candle. It declares the shaft, the `grip` halfway up, the `light` socket, mass and wax. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/practical-lighting/createCandleArchetype.ts#createCandleArchetype`, which calls:

- `packages/archetypes/src/internal/practical-lighting/drawLight.ts#drawLight`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states the radius and half length as laws of `AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes and mass properties are computed by the model compiler.
