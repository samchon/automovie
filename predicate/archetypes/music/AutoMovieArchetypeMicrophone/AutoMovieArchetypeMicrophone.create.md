# packages/archetypes/src/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create #0b74241 Opened the function, createMicrophoneArchetype, declareHandheldMicrophone, declareMicrophoneStand, MICROPHONE_BANDS, MICROPHONE_UNITS, MICROPHONE_ESTIMATES and the archetype compile path. -->

`create` is an archetype family. It declares a handheld microphone or a tripod boom stand: their parts, the stand's height slider, the grip, head or clip sites and the mass. A slider states a travel, not a motion. It returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/instrument-construction/createMicrophoneArchetype.ts#createMicrophoneArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the kind's dimensions from `MICROPHONE_BANDS` in the units of `MICROPHONE_UNITS`.
- `packages/archetypes/src/internal/instrument-construction/declareHandheldMicrophone.ts#declareHandheldMicrophone`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the handle's run, the axis height, which is also the grille's radius, and the handle's radius.
- `packages/archetypes/src/internal/instrument-construction/declareMicrophoneStand.ts#declareMicrophoneStand`, which calls the same `derive` for the sleeve's top, the upper tube's lower end, the legs' reach and the slider's travel. Its remaining arithmetic halves constants of `MICROPHONE_ESTIMATES`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The repeated legs, the parts' placement, the meshes, the mass properties, the joint and the site frames are computed by the model compiler.
