# packages/archetypes/src/props/household/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.create #6ccd2c7 Opened the public file, createCookingPotArchetype with the two handle declarations and their constants, drawVessel, declareVesselWell and the archetype compile path. -->

`create` is an archetype of a steel saucepan or stockpot. It declares the open well, one long handle or two side bars on arms, their grip sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createCookingPotArchetype.ts#createCookingPotArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawVessel.ts#drawVessel`, which holds the two pots' bands as draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/declareVesselWell.ts#declareVesselWell`, whose runtime sizes go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The handles are module declarations built from constants and anchored to the walls.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
