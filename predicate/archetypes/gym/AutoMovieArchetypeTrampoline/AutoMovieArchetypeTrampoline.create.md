# packages/archetypes/src/gym/AutoMovieArchetypeTrampoline.ts#AutoMovieArchetypeTrampoline.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeTrampoline.ts#AutoMovieArchetypeTrampoline.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeTrampoline.ts#AutoMovieArchetypeTrampoline.create #dc10db1 Opened the function, createTrampolineArchetype, declareTrampoline, TRAMPOLINE_BANDS, TRAMPOLINE_UNITS, TRAMPOLINE_BED, TRAMPOLINE_MARGIN, TRAMPOLINE_RAIL and the archetype compile path. -->

`create` is an archetype family. It declares a trampoline: the bed, four legs, four rails between their tops, the `bed` surface and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createTrampolineArchetype.ts#createTrampolineArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws height, width, length and mass from `TRAMPOLINE_BANDS` in the units of `TRAMPOLINE_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareTrampoline.ts#declareTrampoline`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the floor, the drawn height seen from the bed's top. Its only arithmetic turns the constant `TRAMPOLINE_MARGIN` toward each corner.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The legs stand from the bed's corners and the rails run between the legs' tops by anchors, which the model compiler places, with the meshes, the mass properties and the surface frame.
