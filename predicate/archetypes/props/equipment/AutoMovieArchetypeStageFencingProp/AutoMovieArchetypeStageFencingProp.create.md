# packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create #8ab5cc2 Traced the fencing options through the shared blade factory, profiles, declaration and model adapter. -->

The fencing family passes its foil, epee or sabre parameters to `internal/stage-prop-geometry/createStageBladePropArchetype.ts#createStageBladePropArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` checks the choice and length. The adjacent `declareStageBladeProp.ts#declareStageBladeProp` scales the selected family profile by that length and declares a round guard, power grip and capped shaft. Only the sabre profile requests a bow and edge among those three choices. The family returns `AutoMovieArchetype.IConstruction` through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. Its call to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` resolves the guard, grip and tip geometry and mass properties.
