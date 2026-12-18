# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageSling.ts#AutoMovieArchetypeStageSling.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageSling.ts#AutoMovieArchetypeStageSling.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageSling.ts#AutoMovieArchetypeStageSling.create #f652f44 Inspected the sling choice, both cord declarations, hand cast and compiler handoff. -->

The sling family calls `internal/hand-tool-geometry/createStageSlingArchetype.ts#createStageSlingArchetype`. The neighbouring `drawLongImplement.ts#drawLongImplement` and its `option` build the sling choice for `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. The sibling `declareStageSling.ts#declareStageSling` asks `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` for the cord radius and half the length left beyond the pouch. It declares a downward cast with that stopping distance so the model compiler locates the shared loop and knot anchor. The adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction` after `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` resolves the cast, spans both cords and computes sites and mass.
