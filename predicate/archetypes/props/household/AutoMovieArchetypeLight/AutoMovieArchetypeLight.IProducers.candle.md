# packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.candle

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.candle

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.candle #b75ffc1 Read the candle signature and getter in the light catalogue. -->

The light family declares `PRODUCERS.candle` as a reference to `AutoMovieArchetypeCandle.create`. Reading this `IProducers["candle"]` function does not call it or any helper. Model compilation of the taper is outside the lookup.
