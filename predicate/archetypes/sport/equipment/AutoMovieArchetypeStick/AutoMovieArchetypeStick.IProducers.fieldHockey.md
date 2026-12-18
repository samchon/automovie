# packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.fieldHockey

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.fieldHockey

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.fieldHockey #003d24c Opened the signature, both producer tables and the field hockey producer chain. -->

This signature is the slot for the saved `fieldHockey` selector. It declares parameters, an optional seed and the returned construction of a field hockey stick, and holds no implementation.

The implementation a caller reaches through it is `packages/archetypes/src/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.create` from `packages/archetypes/src/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.PRODUCERS.fieldHockey`, or directly `packages/archetypes/src/internal/sport-implements/createFieldHockeyStickArchetype.ts#createFieldHockeyStickArchetype` from `packages/archetypes/src/internal/sport-implements/STICK_PRODUCERS.ts#STICK_PRODUCERS.fieldHockey`. That producer only draws with the model compiler on the request `drawStick` states, calls `declareFieldHockeyStick`, whose proportions are `AutoMovieCoreModelCompiler.derive` laws, and compiles.
