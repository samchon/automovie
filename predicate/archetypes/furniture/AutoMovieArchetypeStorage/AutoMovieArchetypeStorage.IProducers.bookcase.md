# packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase #a517243 Compared the optional bookcase arguments with the getter in PRODUCERS. -->

For open shelving the family table returns `AutoMovieArchetypeBookcase.create` with type `IProducers["bookcase"]`. The getter calls no helper and applies no defaults. Model compilation is unnecessary until the caller supplies a construction request.
