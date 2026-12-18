# packages/archetypes/src/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create #5cab262 Opened the function, createGuitarArchetype, drawInstrument, GUITAR_LAWS, declareGuitar, declareStrings, the stringed construction constants and the archetype compile path. -->

`create` is an archetype family. It declares a steel-string guitar: body, neck, headstock, six strings, twenty repeated frets, the body, neck, lap and strap contacts and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/instrument-construction/createGuitarArchetype.ts#createGuitarArchetype`, which calls:

- `packages/archetypes/src/internal/instrument-construction/drawInstrument.ts#drawInstrument`, which only names the guitar's bands, units and `GUITAR_LAWS`, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the free dimensions and evaluates the laws for the neck reach, the fingerboard's length and midpoint width and the fret contacts' start and span. The laws' coefficients are constants.
- `packages/archetypes/src/internal/stringed-instruments/declareGuitar.ts#declareGuitar`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the outer strings' half spans, the headstock's width, and the places of the saddle, the frets' course and the strumming surface back from the nut, and `packages/archetypes/src/internal/stringed-instruments/declareStrings.ts#declareStrings`, which only writes one bar per string with its spread along the nut and saddle lines.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The frets' equal-tempered places, each fret's length cast between the outer strings, the meshes, the mass properties and every site frame are computed by the model compiler.
