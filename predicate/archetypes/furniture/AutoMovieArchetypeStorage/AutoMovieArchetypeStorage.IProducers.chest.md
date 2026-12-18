# packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest #d9e13d6 Checked the chest member against its drawer unit getter. -->

The chest entry in the storage catalogue returns `AutoMovieArchetypeDrawerUnit.create` as `IProducers["chest"]`. It calls nothing. Drawer parameters belong to a later factory call, so selecting the reference requires no model compilation.
