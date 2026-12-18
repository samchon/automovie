# packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.lantern

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.lantern

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.lantern #d2369e8 Compared the lantern member and its getter with the imported equipment namespace. -->

The lantern selector in the light catalogue returns `AutoMovieArchetypeLantern.create` as `IProducers["lantern"]`. The getter only reads the equipment factory. It makes no calls and needs no model compiler work to expose the function.
