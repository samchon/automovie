# packages/archetypes/src/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create #f4ef122 Opened the function, createShrub, declareShrub, SHRUB_PROPORTIONS, SHRUB_BANDS, SHRUB_UNITS and the archetype compile path. -->

`create` is an archetype family for a common boxwood. It declares three stems, each with a hidden third of the crown's ellipsoid, one skin covering the thirds, one hinge per stem, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plant-geometry/createShrub.ts#createShrub`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the height, width and mass from their bands.
- `packages/archetypes/src/internal/plant-geometry/declareShrub.ts#declareShrub`, which builds the declaration. The crown's base, middle and radii and each stem's radius and ends are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The shares are provisional authored constants and the bands are read. The ellipsoid, strut and skin meshes, joint frames and mass properties are computed by the model compiler.
