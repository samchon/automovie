# packages/archetypes/src/sport/equipment/AutoMovieArchetypeGlove.ts#AutoMovieArchetypeGlove.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGlove.ts#AutoMovieArchetypeGlove.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeGlove.ts#AutoMovieArchetypeGlove.create #ef95793 Opened the function, createGloveArchetype, GLOVE_BANDS, GLOVE_THICKNESS, GLOVE_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a baseball glove lying on its back: one leather box, the wrist `hand` socket, the `pocket` surface and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/wearable-geometry/createGloveArchetype.ts#createGloveArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the fielder's or the catcher's bands from `GLOVE_BANDS` and draws width, length and mass in the units of `GLOVE_UNITS`.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), for the pocket's width, half the glove's, and its depth, a third of the glove's length.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The box's thickness is the kind's entry of `GLOVE_THICKNESS` and its name follows the kind. The mesh, the box's placement on the floor, the mass properties and both site frames are computed by the model compiler.
