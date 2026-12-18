# packages/archetypes/src/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.create #512a1d9 Opened the function, createBarrelArchetype with drawBarrel and declareBarrel, BARREL_BANDS, BARREL_DRUMS, BARREL_UNITS and the archetype compile path. -->

`create` is an archetype family for an upright empty steel drum or beer keg. It declares one cylinder, its ground connection, the two rim grips, the `top` stacking site, mass, steel material and resting surface. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/furniture-geometry/createBarrelArchetype.ts#createBarrelArchetype`, which calls:

- `packages/archetypes/src/internal/furniture-geometry/createBarrelArchetype.ts#drawBarrel`, which holds the draw data: the kind, the drum drawing's height and mass pair, and the bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/furniture-geometry/createBarrelArchetype.ts#declareBarrel`, which builds the declaration. The radius is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The drum figures and keg bands are read from drawings and listings. The cylinder mesh, the site places and the mass properties are computed by the model compiler.
