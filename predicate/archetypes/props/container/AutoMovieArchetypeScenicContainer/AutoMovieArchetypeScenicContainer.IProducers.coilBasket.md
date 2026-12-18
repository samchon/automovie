# packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.coilBasket

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.coilBasket

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.coilBasket #5e92aea Opened the coil basket member and the scenic basket getter. -->

The scenic container family maps `coilBasket` to `AutoMovieArchetypeScenicBasket.create`. The getter only returns this `IProducers["coilBasket"]` reference. It neither calls a helper nor requests model compilation for the coils.
