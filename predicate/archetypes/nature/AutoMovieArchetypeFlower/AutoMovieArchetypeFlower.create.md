# packages/archetypes/src/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.create #c4dd10d Opened the function, createFlower, declareFlower, FLOWER_PROPORTIONS, FLOWER_BANDS, FLOWER_UNITS and the archetype compile path. -->

`create` is an archetype family for an oxeye daisy. It declares the stem, rays, disc and repeated basal leaf, their connections, the `stem` hinge with its travel, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plant-geometry/createFlower.ts#createFlower`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the height, bloom, leaf length and mass from their bands.
- `packages/archetypes/src/internal/plant-geometry/declareFlower.ts#declareFlower`, which builds the declaration. The leaf's kite points, the ray and disc radii and the stem's length are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The part proportions are authored constants and the bands are read. The meshes, repeated leaves, joint frame and mass properties are computed by the model compiler.
