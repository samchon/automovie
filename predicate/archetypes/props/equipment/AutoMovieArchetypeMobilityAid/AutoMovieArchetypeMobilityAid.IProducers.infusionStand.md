# packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.infusionStand

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.infusionStand

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.infusionStand #17feb4e Opened the member, the PRODUCERS getter behind it and AutoMovieArchetypeInfusionStand.create. -->

The infusion stand member records the signature a caller gets for the stand: optional settings and seed, and an infusion stand construction. Its implementation is a one-line accessor yielding `packages/archetypes/src/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create`. There is no branch, arithmetic or call between the selector and that constructor, whose own declaration and compilation are evidenced where it is defined.
