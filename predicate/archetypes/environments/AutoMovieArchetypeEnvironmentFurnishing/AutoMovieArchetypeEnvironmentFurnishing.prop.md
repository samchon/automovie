# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop #0000000 Opened the public file, createEnvironmentProp and furnishingSource. -->

`prop` returns a module that states a finished model as a prop, an `IAutoMovieEnvironmentObject` with its articulation and any placement claim or asset reference.

The module calls `packages/archetypes/src/internal/room-furnishing/createEnvironmentProp.ts#createEnvironmentProp`, which wraps the model with `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#furnishingSource` and copies the given facts. No frame, size or support is computed here.
