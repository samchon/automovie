# packages/archetypes/src/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create #9887792 Opened the function, createBugleArchetype, drawInstrument, INSTRUMENT_BANDS, INSTRUMENT_BUILD_UNITS, MARCHING_CONSTRUCTION_ESTIMATES and the archetype compile path. -->

`create` is an archetype family. It declares a bugle lying flat: two runs of tube, two round elbows, the bell, the `grip`, the `mouthpiece` socket and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/instrument-construction/createBugleArchetype.ts#createBugleArchetype`, which calls:

- `packages/archetypes/src/internal/instrument-construction/drawInstrument.ts#drawInstrument`, which only names the bugle's bands and units, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws length, bell and mass from them.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), for the places along the drawn length (the back elbow, the bell's throat and the bell's mouth) and for the bell's radius, half its own drawn width, to either side of the middle plane, which also sets the runs apart. The tube's radius halves a constant of `MARCHING_CONSTRUCTION_ESTIMATES`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes of the tubes, the mass properties, the grip's size from its tube and both site frames are computed by the model compiler.
