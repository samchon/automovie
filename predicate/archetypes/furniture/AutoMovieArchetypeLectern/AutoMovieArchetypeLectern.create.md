# packages/archetypes/src/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.create #77cd907 Opened the function, createLecternArchetype, LECTERN_BANDS, LECTERN_UNITS and the archetype compile path. -->

`create` is an archetype family for a floor lectern. It declares a cabinet, a sloped reading slab, their connections, the `top` surface, the `front` ledge, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/table-geometry/createLecternArchetype.ts#createLecternArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits and draws the reading surface's figures, the height, slope and mass.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the cabinet's height under the surface's rise.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The surface's rise and run at its fixed slope are recorded constants, and the slab's thickness is an authored estimate. The turned slab, meshes and mass properties are computed by the model compiler.
