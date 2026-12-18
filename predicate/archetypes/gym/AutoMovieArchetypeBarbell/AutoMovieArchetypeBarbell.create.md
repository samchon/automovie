# packages/archetypes/src/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create #413063b Opened create, createBarbellArchetype, declareBarbell, the barbell bands, units and constants and the archetype compile path. -->

`create` is an archetype family. It declares a weightlifting barbell: the shaft in pieces, a sleeve at each end, the loaded discs, the two hand sites and the steel mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/load-models/createBarbellArchetype.ts#createBarbellArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the bar's length, diameter, mass, grip and load from the bands of the chosen kind.
- `packages/archetypes/src/internal/load-models/declareBarbell.ts#declareBarbell` builds the declaration. Where the shaft under a hand ends, at the hand's reach or the collar, is a cast the compiler stops at the nearer plane, and the shaft beyond it vanishes when nothing is left. The discs end by a cast that stops at their thickness or the sleeve's end.
- The declaration's figures follow from the model's own dimensions: a disc stack as thick as its load makes it, and the hands and ends at half the grip and half the length. Those halves, the shaft's radius and the stack's thickness are each written from the drawn value by `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` as a law that `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) reads.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

The casts, meshes, mass sharing and total, and site frames are the model compiler's.
