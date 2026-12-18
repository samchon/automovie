# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.bugle #58aa122 Opened the member and followed the bugle entries of both tables. -->

Only a signature: the member types the bugle producer and computes nothing.

Its implementations are `packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.PRODUCERS.bugle`, which is `packages/archetypes/src/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.create`, and `packages/archetypes/src/internal/instrument-construction/INSTRUMENT_PRODUCERS.ts#INSTRUMENT_PRODUCERS.bugle`, which is `packages/archetypes/src/internal/instrument-construction/createBugleArchetype.ts#createBugleArchetype` and is what the public one calls. It declares the tubes and sites, with places along the length from `AutoMovieCoreModelCompiler.derive`, and hands them to the model compiler.
