# packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.saucepan

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.saucepan

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.IProducers.saucepan #66ff08a Read the saucepan member and its cooking pot getter. -->

The vessel family exposes `AutoMovieArchetypeCookingPot.create` through `PRODUCERS.saucepan`. The `IProducers["saucepan"]` getter makes no calls and binds no handle style. The caller still supplies cooking pot parameters before model compilation.
