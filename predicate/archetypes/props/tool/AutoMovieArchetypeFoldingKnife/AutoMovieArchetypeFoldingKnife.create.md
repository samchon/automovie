# packages/archetypes/src/props/tool/AutoMovieArchetypeFoldingKnife.ts#AutoMovieArchetypeFoldingKnife.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeFoldingKnife.ts#AutoMovieArchetypeFoldingKnife.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeFoldingKnife.ts#AutoMovieArchetypeFoldingKnife.create #bb7fdba Opened create, createFoldingKnifeArchetype, the knife size table and the archetype compile path. -->

This family function declares a folding knife: handle, blade, the blade's hinge with its 180 degree travel, a thumb stud button, the `grip` and `point` sites and the mass. A hinge is declared, but nothing moves it here. The result is an `IConstruction`.

The body calls `packages/archetypes/src/internal/hand-tool-geometry/createFoldingKnifeArchetype.ts#createFoldingKnifeArchetype`. It opens the description with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), reads every size from `packages/archetypes/src/internal/hand-tool-geometry/FOLDING_KNIFE_SIZE.ts#FOLDING_KNIFE_SIZE` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

No author or seed changes a size, so the blade's height as a share of the handle's depth is arithmetic on table constants. The pivot and stud are anchors inset from part ends; the compiler places them, folds the blade, meshes the parts and computes mass properties and frames.
