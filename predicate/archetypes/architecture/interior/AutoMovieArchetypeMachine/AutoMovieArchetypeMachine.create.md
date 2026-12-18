# packages/archetypes/src/architecture/interior/AutoMovieArchetypeMachine.ts#AutoMovieArchetypeMachine.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMachine.ts#AutoMovieArchetypeMachine.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeMachine.ts#AutoMovieArchetypeMachine.create #1cf2707 Opened the function, createMachineArchetype, the vending machine, pay station and cash machine producers, drawMachine, declareServiceCabinet and the archetype compile path. -->

`create` reads a saved machine recipe. It declares nothing itself, states no motion and returns the `AutoMovieArchetype.IConstruction` of the recipe's kind.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createMachineArchetype.ts#createMachineArchetype`, which only selects by `params.kind` one of `createVendingMachineArchetype.ts#createVendingMachineArchetype`, `createPayStationArchetype.ts#createPayStationArchetype` and `createAtmArchetype.ts#createAtmArchetype` beside it.

Each producer holds its machine's read figures, asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for the dimensions through `drawMachine.ts#drawMachine`, builds its cabinet with `declareServiceCabinet.ts#declareServiceCabinet` and hands the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which the model compiler compiles. The one value that follows from a drawn size, the cash machine's contact depth, is computed by `AutoMovieCoreModelCompiler.derive`.
