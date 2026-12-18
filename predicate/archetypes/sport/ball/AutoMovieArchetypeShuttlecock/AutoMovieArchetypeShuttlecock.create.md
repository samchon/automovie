# packages/archetypes/src/sport/ball/AutoMovieArchetypeShuttlecock.ts#AutoMovieArchetypeShuttlecock.create

## @evidence ../../../../../packages/archetypes/src/sport/ball/AutoMovieArchetypeShuttlecock.ts#AutoMovieArchetypeShuttlecock.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/ball/AutoMovieArchetypeShuttlecock.ts#AutoMovieArchetypeShuttlecock.create #689ad54 Opened create, createShuttlecockArchetype and declareShuttlecock. -->

The shuttlecock is declared as a cork sphere and one feather repeated round a circle, with a grip on the cork and a striking surface at the nose. The function returns it compiled.

The only step in `create` is `packages/archetypes/src/internal/racquet-geometry/createShuttlecockArchetype.ts#createShuttlecockArchetype`. That calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, which also evaluates the vane's half chord as a law of the skirt's diameter, then `packages/archetypes/src/internal/racquet-geometry/declareShuttlecock.ts#declareShuttlecock`, then `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The cork's radius, the quill's mounting radius, the skirt's radius, the crest height, the near side of the vane's tip and the root's plane are `AutoMovieCoreModelCompiler.derive` laws. The feather's tip and root are casts, so the compiler solves the lean that keeps the feather its drawn length, and it places the sixteen copies.
