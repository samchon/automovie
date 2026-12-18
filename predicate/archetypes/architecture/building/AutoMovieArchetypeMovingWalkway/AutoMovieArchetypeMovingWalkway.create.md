# packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create #3c39ab1 Opened the function, createMovingWalkwayArchetype, declareMovingWalkway, declareBoxes, declareBars, the walkway's bands, units, plate, landing and rail offset and the archetype compile path. -->

`create` is an archetype family. It declares a level moving walkway: two landing plates, the band's top, two handrails, the landing, band and handrail sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/passenger-conveyance/createMovingWalkwayArchetype.ts#createMovingWalkwayArchetype`, which declares the walkway and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws length, width, handrail height and mass from the walkway's bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes from the drawn width where each handrail stands and how wide the landings are.
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes` and `declareBars.ts#declareBars`, which only rearrange their rows into parts and connections.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The plates' and rails' frames and the mass properties are computed by the model compiler.
