# packages/archetypes/src/props/equipment/AutoMovieArchetypeLaceUpShoe.ts#AutoMovieArchetypeLaceUpShoe.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLaceUpShoe.ts#AutoMovieArchetypeLaceUpShoe.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLaceUpShoe.ts#AutoMovieArchetypeLaceUpShoe.create #7e67d72 Opened the function, createLaceUpShoeArchetype with its local point builder and constants, the band constructors, the Core draw and derive and AutoMovieArchetype.compile. -->

A practice shoe family with a drawn footprint and three open eyelets a side. It declares the sole, upper, tongue, rails and eyelet rings, two lace apertures and the mass, returning `AutoMovieArchetype.IConstruction`; lacing it is left to motion elsewhere.

The method forwards to `packages/archetypes/src/internal/wearable-geometry/createLaceUpShoeArchetype.ts#createLaceUpShoeArchetype`. Its bands come from `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which records a range, and length and width are drawn by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler).

Every point is written for a sole 0.29 m by 0.115 m. The local `at` states each point's X as a share of the width and Z as a share of the length and has `AutoMovieCoreModelCompiler.derive` (model compiler) evaluate both; heights and the eyelet constants do not move. Mapping the outline and sides into lists only repeats declarations.

The parts go to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and on to `AutoMovieCoreModelCompiler.compile` (model compiler), which builds the convex shells and rings, ends the tabs on the wire and places the apertures. The returned archetype adds Core's pose reader (model compiler), `readArchetypeOperation` and the copying `createArchetypeBody`.
