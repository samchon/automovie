# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFootwear.ts#AutoMovieArchetypeStageFootwear.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFootwear.ts#AutoMovieArchetypeStageFootwear.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFootwear.ts#AutoMovieArchetypeStageFootwear.create #292ac67 Read the footwear draw and all wall, stay, loop and site declarations through compilation. -->

The footwear family names a shoe or sock in `internal/wearable-geometry/createStageFootwearArchetype.ts#createStageFootwearArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` resolves length, width and height. In that folder `declareStageFootwear.ts#declareStageFootwear` adds the selected profile’s wall allowance to the cavity dimensions. Its `IAutoMovieModelDeclaration` connects uppers and ends to the sole and references the heel for the pull stays. No foot pose or fit enters the declaration. The result is `AutoMovieArchetype.IConstruction` from `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` places the walls, spans the pull and resolves contacts and mass.
