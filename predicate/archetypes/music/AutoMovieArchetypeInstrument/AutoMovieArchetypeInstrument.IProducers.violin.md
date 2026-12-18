# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.IProducers.violin #0eb3a9e Opened the member and followed the violin entries of both tables. -->

A type member only: it fixes the parameters and result of the violin producer and runs nothing.

It is implemented twice. The public table entry `packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.PRODUCERS.violin` is `packages/archetypes/src/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create`, and the internal `packages/archetypes/src/internal/instrument-construction/INSTRUMENT_PRODUCERS.ts#INSTRUMENT_PRODUCERS.violin` is `packages/archetypes/src/internal/instrument-construction/createViolinArchetype.ts#createViolinArchetype`, reached by the former. It draws with the model compiler and compiles `declareViolin`'s declaration, whose derived places come from `AutoMovieCoreModelCompiler.derive`.
