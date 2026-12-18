# packages/archetypes/src/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeEquinePackLoad.ts#AutoMovieArchetypeEquinePackLoad.prepare #1bf76c8 Opened prepareEquinePackLoadArchetype with its declaration, the horse's affordance reader and the compile path. -->

A shared base of tack: it declares the box that hangs on each side of a pack saddle, with its mass, material and one `base` site, and returns the same compiled model for both sides.

`prepare` calls `packages/archetypes/src/internal/equine-body-placement/prepareEquinePackLoadArchetype.ts#prepareEquinePackLoadArchetype`, which reaches:

- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult`, a reader of the horse's compiled result, through `packages/archetypes/src/internal/model-assembly/archetypeAffordance.ts#archetypeAffordance`; a missing pad is refused by `refuseArchetypeAffordance` and `refuseArchetypeOperation`, which only shape a finding;
- `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which states each admissible range: above zero and no more than the pad's compiled width and depth, and the author's one thickness;
- `AutoMovieCoreModelCompiler.draw`, the model compiler's admission of the box;
- `declarePackLoad` in the same helper file, which builds the declaration from the three admitted lengths and the mass;
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the model compiler and the reading of its result.

The `Math.max` with the smallest positive number states the open lower end of the thickness band; it is not a size of anything. The model compiler places the box's inner face on the origin and computes its mass properties.
