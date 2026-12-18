# packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of #42d040a Opened createArchetypeBand. -->

States one dimension's band as `IAutoMovieModelBand` data.

It calls `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`, which throws when the ends are reversed and otherwise returns the unit, the two ends, the source and the provisional flag as given. Holding data is all it does: no midpoint, conversion or draw.
