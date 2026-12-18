# packages/archetypes/src/props/container/AutoMovieArchetypeDrinkware.ts#AutoMovieArchetypeDrinkware.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeDrinkware.ts#AutoMovieArchetypeDrinkware.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeDrinkware.ts#AutoMovieArchetypeDrinkware.create #d45ba76 Opened the public file, createDrinkwareArchetype with drawDrinkware, declareDrinkware, declareHandle, declareStem and declareNeck and their constants, sumArchetypeTerms and the archetype compile path. -->

`create` is an archetype family of seven drinking vessels. It declares the body, a mug's or cup's handle, a wine glass's foot and stem or a bottle's neck, the grip, `lip` and `mouth` sites, a beer bottle's shards and fracture energy, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#createDrinkwareArchetype`, which calls:

- `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#drawDrinkware`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#declareDrinkware`, which builds the declaration.
- `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#declareHandle`, the hook bar on two stubs; the greater of its centred and lowest stub heights is a threshold law.
- `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#declareStem`, the foot and stem.
- `packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.ts#declareNeck`, the neck and mouth.
- `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which compute every size and the filled mass from the drawn values.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
