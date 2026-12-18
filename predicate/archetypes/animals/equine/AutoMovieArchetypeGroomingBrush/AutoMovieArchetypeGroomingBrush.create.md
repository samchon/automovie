# packages/archetypes/src/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create #db2c9e2 Followed createGroomingBrushArchetype into its band and unit tables and declareGroomingBrush. -->

This family states a body brush: a box of bristles standing on the origin, a box back seated on the bristles, a `grip` on the back's top, a working `face` under the bristles, a mass and a wood material.

Its single call is `packages/archetypes/src/internal/animal-care-props/createGroomingBrushArchetype.ts#createGroomingBrushArchetype`, which

1. draws length, width and bristle depth with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) from `GROOMING_BRUSH_BANDS` and `GROOMING_BRUSH_UNITS`, both family data;
2. builds the declaration with `packages/archetypes/src/internal/animal-care-props/declareGroomingBrush.ts#declareGroomingBrush`, which places the three drawn dimensions and the authored back thickness straight into shapes and anchors;
3. compiles it with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, that is `AutoMovieCoreModelCompiler.compile` followed by the constructor's `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.

Nothing in the family derives a number from a drawn dimension. The model compiler stacks the two boxes, finds the site frames and computes the mass properties.
