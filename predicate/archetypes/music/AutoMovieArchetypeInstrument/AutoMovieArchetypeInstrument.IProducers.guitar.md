# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.guitar #94c1704 Opened the member and followed the guitar entries of both tables. -->

A type member only: it fixes what the guitar producer accepts and returns. No statement in it runs.

Two objects implement it. `packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.PRODUCERS.guitar` is `packages/archetypes/src/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create`. `packages/archetypes/src/internal/instrument-construction/INSTRUMENT_PRODUCERS.ts#INSTRUMENT_PRODUCERS.guitar` is `packages/archetypes/src/internal/instrument-construction/createGuitarArchetype.ts#createGuitarArchetype`, which the public one reaches. The latter lets `AutoMovieCoreModelCompiler.draw` evaluate the guitar's laws and `declareGuitar` declare the model that the model compiler compiles.
