# packages/archetypes/src/architecture/structure/AutoMovieArchetypePayStation.ts#AutoMovieArchetypePayStation.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypePayStation.ts#AutoMovieArchetypePayStation.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypePayStation.ts#AutoMovieArchetypePayStation.create #603aaa4 Opened the function, createPayStationArchetype, drawMachine, declareServiceCabinet, the service cabinet's bands, models and units and the archetype compile path. -->

`create` is an archetype family. It declares a parking pay station: the body box with its `front` and `side` surfaces, a spacer and a head stacked on it, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createPayStationArchetype.ts#createPayStationArchetype`, which holds the spacer's height and the head's read size, computes no value and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawMachine.ts#drawMachine` for the request, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the body's sizes and mass.
- `packages/archetypes/src/internal/cabinet-and-appliance/declareServiceCabinet.ts#declareServiceCabinet`, which builds the body from those sizes.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The spacer and head state that they stand on the part below; the model compiler places them.
