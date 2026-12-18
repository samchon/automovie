# packages/archetypes/src/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create #2b9e34a Opened the public file, createPendantLampArchetype, drawLight, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype of a pendant lamp. It declares the cord and shade below a ceiling `hook`, the `grip`, the downward `light` socket, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/practical-lighting/createPendantLampArchetype.ts#createPendantLampArchetype`, which calls:

- `packages/archetypes/src/internal/practical-lighting/drawLight.ts#drawLight`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which states the cord's end, the mouth's depth and the shade radius as laws of `AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The cord radius is a constant. The meshes and mass properties are computed by the model compiler.
