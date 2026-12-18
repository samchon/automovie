# packages/archetypes/src/sport/equipment/AutoMovieArchetypeRelayBaton.ts#AutoMovieArchetypeRelayBaton.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRelayBaton.ts#AutoMovieArchetypeRelayBaton.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRelayBaton.ts#AutoMovieArchetypeRelayBaton.create #295c198 Opened the function, createRelayBatonArchetype, declareRelayBaton, the family's bands and units and the archetype compile path. -->

`create` is an archetype family returning `AutoMovieArchetype.IConstruction`. Its declaration of a relay baton is one upright cylinder with a `grip` along it, `front` and `back` surfaces at its ends and an aluminium mass. No motion is stated.

The body is one call to `packages/archetypes/src/internal/sport-implements/createRelayBatonArchetype.ts#createRelayBatonArchetype`. That producer reaches three functions:

1. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) admits fixed values and draws length, diameter and mass from `RELAY_BATON_BANDS`, the family's data.
2. `packages/archetypes/src/internal/sport-implements/declareRelayBaton.ts#declareRelayBaton` builds the declaration and calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the cylinder's radius from the drawn diameter. Height, aperture and grip length are drawn values passed through, and the ends are named by anchors (`align` min and max) rather than by coordinates.
3. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) and wraps the result. The constructor behind it uses `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`, which only read and copy compiled records.

The tube's mesh, the end positions, site frames and mass properties come from the model compiler.
