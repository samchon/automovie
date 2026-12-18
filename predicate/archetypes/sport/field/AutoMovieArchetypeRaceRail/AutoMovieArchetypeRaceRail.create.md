# packages/archetypes/src/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.create #5e52c07 Opened create, createRaceRailArchetype and declareRaceRail. -->

A family function for a racecourse rail. It declares one post, the rail that reaches the next copy of that post, a repeat of the pair round an oval, and a start site.

The call chain is `packages/archetypes/src/internal/track-apparatus/createRaceRailArchetype.ts#createRaceRailArchetype`, then `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` for the figures, `packages/archetypes/src/internal/track-apparatus/declareRaceRail.ts#declareRaceRail` for the declaration, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

No code on this path counts posts, divides the lap or places a copy. The repeat states the oval's lap and radius and the spacing, and the model compiler works out how many posts fit, where the last one stands, each rail's length and direction and the total mass from the mass of one pair.
