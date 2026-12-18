# packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe #f9ff746 Read the wardrobe signature and the hinged cabinet reference it exposes. -->

The storage family declares `PRODUCERS.wardrobe` as `IProducers["wardrobe"]`. It returns `AutoMovieArchetypeHingedCabinet.create` without invoking it or fixing the cabinet kind. The getter has no helper calls or values for the model compiler to derive.
