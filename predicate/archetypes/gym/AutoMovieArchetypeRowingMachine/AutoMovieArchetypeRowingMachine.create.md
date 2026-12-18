# packages/archetypes/src/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create #8755d9f Opened the function, createRowingMachineArchetype, declareRowingMachine, ROWING_MACHINE_BANDS, ROWING_MACHINE_LEGS, ROWING_MACHINE_UNITS, the machine's constants and the archetype compile path. -->

`create` is an archetype family. It declares a rowing machine: rail, feet, seat, flywheel housing, stretcher plates and handle, the seat and handle sliders, the two fixed pedals, the seat and grip sites and the mass. Sliders state a travel, not a motion. It returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createRowingMachineArchetype.ts#createRowingMachineArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks the legs' figures from `ROWING_MACHINE_LEGS` and draws the free dimensions from `ROWING_MACHINE_BANDS`, in the units of `ROWING_MACHINE_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareRowingMachine.ts#declareRowingMachine`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the rail's top, the feet's height, the handle's ends and hand lengths and both sliders' travel. The handle's radius is half the constant `ROWING_MACHINE_GRIP`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The connections that stand the feet, seat, flywheel and tilted plates on the rail, the joint frames, the meshes, the mass properties and the site frames are computed by the model compiler.
