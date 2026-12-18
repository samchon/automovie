# packages/archetypes/src/props/tool/AutoMovieArchetypeCraftTool.ts#AutoMovieArchetypeCraftTool.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeCraftTool.ts#AutoMovieArchetypeCraftTool.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeCraftTool.ts#AutoMovieArchetypeCraftTool.create #705c3d5 Opened create, createCraftTool, the craft tool size table and the archetype compile path. -->

`create` declares one of four slender hand tools: a shaft, its `grip`, its `tip`, a knitting needle's `stitch` flat and the mass. It is an archetype family with no motion and returns `IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createCraftTool.ts#createCraftTool`. That offers each kind's row of `packages/archetypes/src/internal/hand-tool-geometry/CRAFT_TOOL_SIZES.ts#CRAFT_TOOL_SIZES` to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) as figures, then hands the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the model compiler. Its local `figures` function only picks three fields of a row.

No dimension here can be changed by an author, so the halved held run, the doubled radius and the stitch's offset behind the tip are arithmetic on the table's constants. Mesh, mass properties and site frames come from the compiler.
