# packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.floorLamp

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.floorLamp

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.floorLamp #4eea17b Opened the floor lamp member and its shared standing lamp getter. -->

The light family maps `floorLamp` to `AutoMovieArchetypeStandingLamp.create` without binding the lamp kind. Reading `IProducers["floorLamp"]` invokes no helper and initiates no model compilation.
