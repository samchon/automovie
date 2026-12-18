# packages/archetypes/src/props/tool/AutoMovieArchetypeShavingRazor.ts#AutoMovieArchetypeShavingRazor.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeShavingRazor.ts#AutoMovieArchetypeShavingRazor.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeShavingRazor.ts#AutoMovieArchetypeShavingRazor.create #21c7904 Opened create, createShavingRazorArchetype, drawCareItem, the cartridge constants and the archetype compile path. -->

`create` declares a razor of one of the two read models: a round handle, its cartridge, a power `grip`, the shaving `face` and a mass. It returns `IConstruction` and states no motion.

It only calls `packages/archetypes/src/internal/handheld-accessories/createShavingRazorArchetype.ts#createShavingRazorArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) takes the request of `packages/archetypes/src/internal/handheld-accessories/drawCareItem.ts#drawCareItem`, which states every care item's bands and model figures as data, and picks the razor model, length, width and mass.
- The handle's run, the drawn length less the constant cartridge depth, and the head's height, a multiple of the drawn width, are each a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The handle's radius and lift are half its drawn width, a law `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes for the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` builds it with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

Meshes, the head's seating at the length, site frames and mass properties are the model compiler's.
