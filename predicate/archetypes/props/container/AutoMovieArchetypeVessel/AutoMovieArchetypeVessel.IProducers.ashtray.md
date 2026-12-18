# packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.ashtray

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.ashtray

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.ashtray #d7b59df Checked the ashtray getter and the household import against the signature. -->

The `ashtray` catalogue entry returns the household factory `AutoMovieArchetypeAshtray.create`. Its `IProducers["ashtray"]` getter invokes no code to resolve the optional glass model or seed. No model compiler calculation is required for this family binding.
