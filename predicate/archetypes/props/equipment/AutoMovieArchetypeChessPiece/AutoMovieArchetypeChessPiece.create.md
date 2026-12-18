# packages/archetypes/src/props/equipment/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.create #b35ff56 Opened the function, createChessPieceArchetype with its local helpers, the piece tables, the Core law evaluator and AutoMovieArchetype.compile. -->

A chess piece family of six kinds in two finishes. It declares a foot, a stem and a head stacked by connections, a pinch near the head, the `base` socket and a wooden mass, and returns `AutoMovieArchetype.IConstruction` with no motion.

`create` forwards to `packages/archetypes/src/internal/handheld-accessories/createChessPieceArchetype.ts#createChessPieceArchetype`. Its local `option` states each kind's figures from the constant height table and constant ratios. The helper then calls `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) to admit the kind and side; `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler), through the local `tall` and `wide`, for every level and width taken as a share of the chosen height or base; and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which reaches `AutoMovieCoreModelCompiler.compile` (model compiler).

The foot's radius, half the chosen base diameter, is `wide(0.5)`. Stacking, meshes, frames and mass properties are the compiler's.

An admitted piece is then held by the `AutoMovieArchetype` constructor, which reads the stacked parts from the rest pose of `AutoMovieCoreCompiledModel.prepare`'s reader (model compiler) through `readArchetypeOperation` and copies the body with `createArchetypeBody`.
