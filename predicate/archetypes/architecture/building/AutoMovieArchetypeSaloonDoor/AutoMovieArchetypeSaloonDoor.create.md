# packages/archetypes/src/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create #1141904 Opened the function, createSaloonDoorArchetype, declareSaloonDoor, SALOON_DOOR_BANDS, SALOON_DOOR_OPENINGS, SALOON_DOOR_SWING and the archetype compile path. -->

`create` is an archetype family. It declares two leaves across a catalogue opening, each on its own double-acting hinge, the two push surfaces and the `passage` aperture, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-openings/createSaloonDoorArchetype.ts#createSaloonDoorArchetype`, which states the opening choice and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions and the opening.
- `packages/archetypes/src/internal/building-openings/declareSaloonDoor.ts#declareSaloonDoor`, which builds the declaration. Half the opening for each leaf, each jamb's place and the passage's height are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The hinge's swing is an authored constant. The part places, joint frames and mass properties are computed by the model compiler.
