# packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create #196c6bf Opened the public file, createEscalatorArchetype with declareEscalator, inclinesEscalator, the escalator constants, declareBoxes, declareBars and the archetype compile path. -->

`create` is an archetype of an escalator's fixed structure. It declares the two landing plates, the coarse step band in three lofts, both handrails, the landing surfaces, the handrail holds, mass and steel. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/passenger-conveyance/createEscalatorArchetype.ts#createEscalatorArchetype`, which calls:

- `packages/archetypes/src/internal/passenger-conveyance/inclinesEscalator.ts#inclinesEscalator`, which lists the offered inclinations with their ratings and radii as data, leaving out 35 degrees where the source disallows it.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/passenger-conveyance/createEscalatorArchetype.ts#declareEscalator`, which states the count of horizontal steps as a threshold law, the flat run, rail offset, sides, inclined reach and upper centre as laws of `AutoMovieCoreModelCompiler.derive` (model compiler), and the upper transition as a ray that the compiler stops on a plane.
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes` and `packages/archetypes/src/internal/vehicle-structures/declareBars.ts#declareBars`, which turn the plate and rail lists into parts and connections.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The anchors, lofts, site frames and mass properties are computed by the model compiler.
