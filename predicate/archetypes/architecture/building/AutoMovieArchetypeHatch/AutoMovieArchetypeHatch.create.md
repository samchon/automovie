# packages/archetypes/src/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create #8ba26ee Opened the function, createHatchArchetype, declareHatch, HATCH_DATA_HATCH, HATCH_BANDS and the archetype compile path. -->

`create` is an archetype family with one drawn dimension, its mass. It declares a curb of four walls, a cover, the `hinge` joint, the `push` surface and the `opening` aperture, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-openings/createHatchArchetype.ts#createHatchArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the mass.
- `packages/archetypes/src/internal/building-openings/declareHatch.ts#declareHatch`, which builds the declaration from the maker's fixed sizes in `HATCH_DATA_HATCH`. No size or place in it follows from a drawn value.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The part places, joint frame and mass properties are computed by the model compiler.
