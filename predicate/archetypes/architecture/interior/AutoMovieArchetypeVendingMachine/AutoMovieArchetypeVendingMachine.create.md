# packages/archetypes/src/architecture/interior/AutoMovieArchetypeVendingMachine.ts#AutoMovieArchetypeVendingMachine.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeVendingMachine.ts#AutoMovieArchetypeVendingMachine.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeVendingMachine.ts#AutoMovieArchetypeVendingMachine.create #9aa6da4 Opened the function, createVendingMachineArchetype, drawMachine, declareServiceCabinet, the service cabinet's bands, models and units and the archetype compile path. -->

`create` is an archetype family. It declares a vending machine as one cabinet box on the floor with the `front` and `side` surfaces, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createVendingMachineArchetype.ts#createVendingMachineArchetype`, which computes no value and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawMachine.ts#drawMachine`, which holds the request: the choice of read model, whose width is a figure of `SERVICE_CABINET_MODELS`, and the bands of `SERVICE_CABINET_BANDS`.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the model and the dimensions.
- `packages/archetypes/src/internal/cabinet-and-appliance/declareServiceCabinet.ts#declareServiceCabinet`, which builds the box, its floor connection and the two sites from the drawn sizes as they are.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The site frames and mass properties are computed by the model compiler.
