# packages/archetypes/src/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create #73d7d9b Opened create, createUprightPianoArchetype, drawInstrument, declareUprightPiano, the keyboard and pedal constants and the archetype compile path. -->

`create` declares an upright piano with its keys, fallboard and damper pedal. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/instrument-construction/createUprightPianoArchetype.ts#createUprightPianoArchetype`. Followed to the end:

- `drawInstrument` lists the piano bands, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the values.
- `declareUprightPiano` states the case, cheeks, key bed, two repeated key rows, fallboard, pedal, joints and the key bed's surface. Which keys are black is read from constant tables. Every size and place taken from a drawn figure goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.

Placing the 88 keys, meshes, mass properties and joint frames are the model compiler's.
