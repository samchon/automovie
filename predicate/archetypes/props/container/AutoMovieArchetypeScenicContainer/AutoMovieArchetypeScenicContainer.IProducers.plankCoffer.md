# packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.plankCoffer

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.plankCoffer

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.plankCoffer #92e57ea Checked the plank coffer declaration and the getter returning its constructor. -->

The family getter `PRODUCERS.plankCoffer` reads `AutoMovieArchetypePlankCoffer.create` with type `IProducers["plankCoffer"]`. It invokes nothing and leaves the lid and body to a separate model construction request.
