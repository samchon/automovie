# packages/archetypes/src/architecture/interior/AutoMovieArchetypeSanitary.ts#AutoMovieArchetypeSanitary.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeSanitary.ts#AutoMovieArchetypeSanitary.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeSanitary.ts#AutoMovieArchetypeSanitary.create #247d046 Opened the function, createSanitaryArchetype and the four producers it selects: createWashbasinArchetype, createToiletArchetype, createBathtubArchetype and createShowerArchetype. -->

`create` is an archetype family read from a saved recipe. Its `kind` selects a washbasin, toilet, bathtub or shower, and it returns that family's `AutoMovieArchetype.IConstruction`. It computes no value.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createSanitaryArchetype.ts#createSanitaryArchetype`, which holds the choice and calls one of:

- `packages/archetypes/src/internal/plumbing-fixtures/createWashbasinArchetype.ts#createWashbasinArchetype`
- `packages/archetypes/src/internal/plumbing-fixtures/createToiletArchetype.ts#createToiletArchetype`
- `packages/archetypes/src/internal/plumbing-fixtures/createBathtubArchetype.ts#createBathtubArchetype`
- `packages/archetypes/src/internal/plumbing-fixtures/createShowerArchetype.ts#createShowerArchetype`

Each draws its dimensions, derives its sizes and places, and compiles its declaration through the model compiler, `packages/core/src/model/AutoMovieCoreModelCompiler.ts`.
