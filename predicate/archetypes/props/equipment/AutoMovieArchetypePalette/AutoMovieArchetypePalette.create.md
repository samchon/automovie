# packages/archetypes/src/props/equipment/AutoMovieArchetypePalette.ts#AutoMovieArchetypePalette.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePalette.ts#AutoMovieArchetypePalette.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePalette.ts#AutoMovieArchetypePalette.create #84b580a Opened the function, createPaletteArchetype, PALETTE_SIZES, the Core law evaluator, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

A held flat board in three kinds: painter's palette, cloth and ribbon. It declares one box, the `hold` handle near its edge, the working `face` and a mass, returning `AutoMovieArchetype.IConstruction` without motion.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createPaletteArchetype.ts#createPaletteArchetype`. Its local `option` states each kind's figures from `handheld-accessories/PALETTE_SIZES.ts#PALETTE_SIZES`; `AutoMovieCoreModelCompiler.draw` (model compiler) admits the kind; `AutoMovieCoreModelCompiler.derive` (model compiler) gives the face's span, the chosen width less the breadth left to the hand. The only other figure is half that constant breadth, the face's shift. `AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` (model compiler), and the constructor reads the reader of `AutoMovieCoreCompiledModel.prepare` and copies the body with `createArchetypeBody`.
