# packages/archetypes/src/props/equipment/AutoMovieArchetypePen.ts#AutoMovieArchetypePen.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePen.ts#AutoMovieArchetypePen.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePen.ts#AutoMovieArchetypePen.create #9fe92ec Opened the function, createPenArchetype, drawStationery and AutoMovieArchetype.compile. -->

A pen family. One barrel strut along `+Z` with a `grip` near its tip, a writing `face` and a composite mass form the declaration, and the result is `AutoMovieArchetype.IConstruction`. Writing itself is not stated here.

`create` hands its arguments to `packages/archetypes/src/internal/handheld-accessories/createPenArchetype.ts#createPenArchetype`, which uses:

- `packages/archetypes/src/internal/handheld-accessories/drawStationery.ts#drawStationery`, which assembles the stationery bands and models into a draw request out of tables alone;
- `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), to admit or draw length, thickness and mass;
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, ending in `AutoMovieCoreModelCompiler.compile` (model compiler).

The barrel's radius is half its drawn diameter, a law that `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` gives to `AutoMovieCoreModelCompiler.derive` (model compiler). Length and thickness otherwise pass through, the grip stands a constant distance back from the tip's anchor, and the mesh, frames and mass properties belong to the compiler.

A pen that compiles passes through the `AutoMovieArchetype` constructor, where `AutoMovieCoreCompiledModel.prepare` (model compiler) makes its reader, `readArchetypeOperation` hands over that reader's rest pose and `createArchetypeBody` rewrites the compiled mass data as the body, unchanged in value.
