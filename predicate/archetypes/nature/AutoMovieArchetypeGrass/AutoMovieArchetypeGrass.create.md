# packages/archetypes/src/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.create #1431f1f Opened the function, createGrass, declareGrass, GRASS_PROPORTIONS, GRASS_BANDS, GRASS_UNITS and the archetype compile path. -->

`create` is an archetype family for a little bluestem clump. It declares a repeated leaf blade, repeated culms with their racemes, one hinge per culm, the blades' connection to the crown's edge, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plant-geometry/createGrass.ts#createGrass`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the height, width, blade sizes and mass from their bands.
- `packages/archetypes/src/internal/plant-geometry/declareGrass.ts#declareGrass`, which builds the declaration. The crown and culm foot radii, the spread, the blade's base corners and the culm and raceme ends are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The counts, lean and shares are authored constants and the bands are read. The blade and strut meshes, the circular courses, joint frames and mass properties are computed by the model compiler.
