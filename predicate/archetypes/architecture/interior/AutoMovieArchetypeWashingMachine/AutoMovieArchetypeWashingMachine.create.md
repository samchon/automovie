# packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashingMachine.ts#AutoMovieArchetypeWashingMachine.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashingMachine.ts#AutoMovieArchetypeWashingMachine.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeWashingMachine.ts#AutoMovieArchetypeWashingMachine.create #f7de3ed Opened the function, createWashingMachineArchetype, declareWashingMachine, drawAppliance, APPLIANCE_BANDS, APPLIANCE_UNITS, APPLIANCE_LOOK and the archetype compile path. -->

`create` is an archetype family. It declares a front-loading washing machine: the back block, the drum and lip extrusions with their openings, the door, its handle and the dial, the `door` hinge, the drum, handle and top sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createWashingMachineArchetype.ts#createWashingMachineArchetype`, which holds the drum's, lip's and handle's sizes and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawAppliance.ts#drawAppliance`, which holds the request with the washer's figures of `APPLIANCE_BANDS`, for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes from the drawn cabinet and door diameter every depth, height and half size the declaration needs: the drum's and door's centre, the hinge, the handle's ends and the sockets' places.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The extrusion meshes, the part places and the mass properties are computed by the model compiler.
