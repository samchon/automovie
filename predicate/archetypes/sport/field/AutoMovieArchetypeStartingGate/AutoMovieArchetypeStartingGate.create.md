# packages/archetypes/src/sport/field/AutoMovieArchetypeStartingGate.ts#AutoMovieArchetypeStartingGate.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeStartingGate.ts#AutoMovieArchetypeStartingGate.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeStartingGate.ts#AutoMovieArchetypeStartingGate.create #4395795 Opened create, createStartingGateArchetype and declareStartingGate. -->

This function builds the horse-racing gate: beams, partitions with their posts, front leaves and rear doors with hinge joints, and a standing surface in each stall. The return is an `IConstruction` of one gate.

Behind it, `packages/archetypes/src/internal/track-apparatus/createStartingGateArchetype.ts#createStartingGateArchetype` fills in the stall count when none is given, draws the free figures with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, declares with `packages/archetypes/src/internal/track-apparatus/declareStartingGate.ts#declareStartingGate` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Every figure that depends on the stall count or a drawn thickness, namely the clear and leaf widths, the beam's length, the run of the leading leaf's positions, the repeat counts, the floor's middle, the rear line, the posts' radius, the left leaf's place and the total mass, is an `AutoMovieCoreModelCompiler.derive` law. The declaration branches only on whether there is more than one stall. The pitch is a read constant, and the repeats, hinges and follower ratios are placed by the compiler.
