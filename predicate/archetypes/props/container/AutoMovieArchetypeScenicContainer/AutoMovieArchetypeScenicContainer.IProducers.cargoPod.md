# packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.cargoPod

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.cargoPod

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.cargoPod #68e7a27 Read the cargo pod type and the getter for the named pod producer. -->

The scenic container catalogue returns `AutoMovieArchetypeCargoPod.create` directly for `cargoPod`. Its `IProducers["cargoPod"]` signature preserves the named family’s affordance type. This access invokes no functions and gives the model compiler no work.
