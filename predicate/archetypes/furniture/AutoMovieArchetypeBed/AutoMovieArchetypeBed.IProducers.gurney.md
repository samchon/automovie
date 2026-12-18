# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.gurney

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.gurney

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.gurney #be9e9c7 Compared the gurney declaration with the getter returning the named factory. -->

For the gurney, the bed catalogue supplies `AutoMovieArchetypeGurney.create` itself. The `IProducers["gurney"]` getter calls no helpers. Only a subsequent factory invocation can request model compilation for the stretcher.
