# packages/archetypes/src/architecture/structure/AutoMovieArchetypeAtm.ts#AutoMovieArchetypeAtm.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeAtm.ts#AutoMovieArchetypeAtm.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeAtm.ts#AutoMovieArchetypeAtm.create #b425b5a Opened the function, createAtmArchetype, drawMachine, declareServiceCabinet, the service cabinet's bands, models and units and the archetype compile path. -->

`create` is an archetype family. It declares a cash machine: the cabinet with its `front` and `side` surfaces, a shelf, the `key5` button, the card, cash and receipt sockets, the `screen` surface, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createAtmArchetype.ts#createAtmArchetype`, which holds NCR's read heights and depths and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawMachine.ts#drawMachine` for the request, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the cabinet's sizes and mass.
- `packages/archetypes/src/internal/cabinet-and-appliance/declareServiceCabinet.ts#declareServiceCabinet`, which builds the cabinet from those sizes.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes from the drawn depth where the key and each slot stand behind the shelf's front edge.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The shelf's place, the contact frames and the mass properties are computed by the model compiler.
