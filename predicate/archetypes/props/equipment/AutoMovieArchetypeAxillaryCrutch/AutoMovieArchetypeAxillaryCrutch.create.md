# packages/archetypes/src/props/equipment/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeAxillaryCrutch.ts#AutoMovieArchetypeAxillaryCrutch.create #2a3df17 Opened the function, createAxillaryCrutchArchetype, its band, unit and constant tables, the Core law evaluator and AutoMovieArchetype.compile. -->

An underarm crutch family. It declares a shaft, a handgrip across it, a pad joined on the shaft's top, the `grip`, `tip` and `pad` contacts and the mass, and returns `AutoMovieArchetype.IConstruction`. The gait that uses it is not declared here.

`create` passes `params` and `seed` to `packages/archetypes/src/internal/handheld-accessories/createAxillaryCrutchArchetype.ts#createAxillaryCrutchArchetype`, which takes the `AXILLARY_CRUTCH_*` tables as data and calls:

- `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for length, tube diameter and mass;
- `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for the handgrip's height, a stated share of the length, and the shaft's end, the length less the pad's height;
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, hence `AutoMovieCoreModelCompiler.compile` (model compiler).

The tube radius, half the drawn diameter, is stated as a law through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which hands it to `AutoMovieCoreModelCompiler.derive` (model compiler). The handgrip's two ends split its constant length on either side. The compiler places the pad, resolves the site frames and computes meshes and mass properties.

The crutch's archetype constructor then asks `AutoMovieCoreCompiledModel.prepare` for a reader and that reader for the standing crutch (model compiler), throws through `readArchetypeOperation` if it refuses, and copies mass, centre of mass and any contact coefficients into `body` with `createArchetypeBody`.
