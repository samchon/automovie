# packages/archetypes/src/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create #198037e Opened the function, createViolinArchetype, drawInstrument, declareViolin, declareStrings, INSTRUMENT_BANDS, INSTRUMENT_BUILD_UNITS, the stringed construction constants and the archetype compile path. -->

`create` is an archetype family. It declares a violin on its back: three body boxes, the neck, the scroll, the four strings and the neck as bars, and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/instrument-construction/createViolinArchetype.ts#createViolinArchetype`, which calls:

- `packages/archetypes/src/internal/instrument-construction/drawInstrument.ts#drawInstrument`, which only names the violin's bands and units, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws its dimensions.
- `packages/archetypes/src/internal/stringed-instruments/declareViolin.ts#declareViolin`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the three boxes' shares of the body's length and the bridge's place, and `packages/archetypes/src/internal/stringed-instruments/declareStrings.ts#declareStrings`, which only writes one bar per string with its spread along the nut and bridge lines.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The connections that join the body, neck and scroll, the strings' spacing and lengths, the meshes, the mass properties and every site frame are computed by the model compiler.
