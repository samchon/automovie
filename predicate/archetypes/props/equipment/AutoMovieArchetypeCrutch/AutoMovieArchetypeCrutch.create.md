# packages/archetypes/src/props/equipment/AutoMovieArchetypeCrutch.ts#AutoMovieArchetypeCrutch.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCrutch.ts#AutoMovieArchetypeCrutch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCrutch.ts#AutoMovieArchetypeCrutch.create #3ef1adc Opened the function, createCrutchArchetype, CRUTCH_BANDS, CRUTCH_SHAPE, the Core draw and derive and AutoMovieArchetype.compile. -->

A forearm crutch family with one free size, the floor-to-grip height. It declares a tip, a shaft, a cuff post, a handle and an open half cuff, the grip, floor and cuff sites and the whole mass, as `AutoMovieArchetype.IConstruction` without motion.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createCrutchArchetype.ts#createCrutchArchetype`. It draws the height with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `handheld-accessories/CRUTCH_BANDS.ts` (data) and reads the fixed cross-sections of `CRUTCH_SHAPE` (data). The one place that moves with the height beyond the height itself, the top of the cuff post a fixed rise above the handle, is a law given to `AutoMovieCoreModelCompiler.derive` (model compiler). The cuff radius and the handle's radius combine only the family's published constants.

The declaration goes to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler). Core sweeps the struts and the cuff path, joins the cuff to the leaning post, finds the clear radius of the cuff aperture and computes mass properties.

The archetype around that model is assembled from `AutoMovieCoreCompiledModel.prepare` (model compiler), `readArchetypeOperation` and `createArchetypeBody`, none of which computes a size.
