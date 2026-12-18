# packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.vase

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.vase

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.vase #df93104 Compared the vase member with the factory returned by PRODUCERS.vase. -->

The vessel family’s `vase` getter reads the function `AutoMovieArchetypeVase.create` as `IProducers["vase"]`. It calls no helper and chooses no dimensions. The model compiler has no values to compute for the lookup.
