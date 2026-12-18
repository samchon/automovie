# packages/archetypes/src/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.create #7330125 Opened the public file, createMoldedCrateArchetype with its law, rib and short helpers and rib counts, drawScenicContainer, declareScenicSupport and the archetype compile path. -->

`create` is an archetype of a molded crate. It declares the floor, the rim rails, ribbed walls as repeats, the `inside` support, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createMoldedCrateArchetype.ts#createMoldedCrateArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawScenicContainer.ts#drawScenicContainer`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the floor and rail heights, the wall as a share of the lesser span by a threshold on their difference, the rib height and the run lengths.
- `packages/archetypes/src/internal/container-geometry/declareScenicSupport.ts#declareScenicSupport`, the supported rectangle on the floor.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The repeated ribs, meshes and mass properties are computed by the model compiler.
