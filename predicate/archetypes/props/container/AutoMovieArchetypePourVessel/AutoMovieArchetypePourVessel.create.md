# packages/archetypes/src/props/container/AutoMovieArchetypePourVessel.ts#AutoMovieArchetypePourVessel.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypePourVessel.ts#AutoMovieArchetypePourVessel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypePourVessel.ts#AutoMovieArchetypePourVessel.create #a1e4c24 Opened the public file, createPourVesselArchetype, declarePourVessel with its law helpers and foot and lip sections, the form, spout and mount tables and the archetype compile path. -->

`create` is an archetype of a serving cup or a spouted pitcher. It declares the floor and tapered wall as lofts, a loop handle on two cast stubs, the `handle`, `mouth` and `lip` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createPourVesselArchetype.ts#createPourVesselArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/createPourVesselArchetype.ts#declarePourVessel`, which builds the declaration. Its radii, spout reach and heights go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler); the stubs meet the wall by a cast the model compiler resolves.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Wall, floor and loop figures are authored constants of each kind. The meshes, part places and mass properties are computed by the model compiler.
