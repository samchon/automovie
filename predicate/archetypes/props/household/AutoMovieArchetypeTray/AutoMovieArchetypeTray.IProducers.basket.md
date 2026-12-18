# packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.basket

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.basket

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.basket #1304337 Checked the basket member and the getter against the carry basket import. -->

The family catalogue binds `PRODUCERS.basket` to `../container/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.create`. Reading it returns the factory with optional basket parameters and seed and a carry basket `AutoMovieArchetype.IConstruction` result. The getter invokes nothing. The model compiler has no geometry or mass to compute for this reference.
