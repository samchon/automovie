# packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.IProducers.woodenFishBasket #90ab3f9 Read the wooden fish basket signature and its PRODUCERS implementation. -->

The wooden fish basket getter exposes `AutoMovieArchetypeScenicBasket.create` as `IProducers["woodenFishBasket"]`. The shared factory still requires the caller’s basket parameters. The family lookup performs no calls and needs no model compiler operation.
