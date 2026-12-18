# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.create #d440299 Opened create, createInstrumentArchetype and INSTRUMENT_PRODUCERS; the five producers it names have their own statements. -->

`create` builds a saved instrument recipe. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/instrument-construction/createInstrumentArchetype.ts#createInstrumentArchetype`, which refuses an unknown kind and otherwise hands the parameters and seed to the producer that `packages/archetypes/src/internal/instrument-construction/INSTRUMENT_PRODUCERS.ts#INSTRUMENT_PRODUCERS` names for it: the upright piano, guitar, violin, side drum or bugle. Each of those draws and compiles through the model compiler, as its own statement shows.
