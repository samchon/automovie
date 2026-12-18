# packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.cane

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.cane

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.cane #89c143b Opened the member, the PRODUCERS getter behind it and AutoMovieArchetypeCane.create. -->

This member types the cane entry of the saved-selector table: a producer taking optional parameters and a seed and returning `AutoMovieArchetype.IConstruction`. The getter `PRODUCERS.cane` that satisfies it returns `packages/archetypes/src/props/equipment/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.create` itself, reading it only when asked. Nothing is called or computed by the getter; what that function states and compiles is evidenced on the cane family.
