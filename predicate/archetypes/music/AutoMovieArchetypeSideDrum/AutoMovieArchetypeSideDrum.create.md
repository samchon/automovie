# packages/archetypes/src/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.create #6afa519 Opened the function, createSideDrumArchetype, drawInstrument, INSTRUMENT_BANDS, INSTRUMENT_BUILD_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a side drum on its bottom head: one round shell, the batter `head` surface, the `sling` hook and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/instrument-construction/createSideDrumArchetype.ts#createSideDrumArchetype`, which calls:

- `packages/archetypes/src/internal/instrument-construction/drawInstrument.ts#drawInstrument`, which only names the drum's bands and units, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws diameter, depth and mass from them.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), for the shell's radius, half its own drawn diameter.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the mass properties and both site frames are computed by the model compiler.
