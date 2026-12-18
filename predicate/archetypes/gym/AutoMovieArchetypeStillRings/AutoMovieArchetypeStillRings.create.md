# packages/archetypes/src/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.create #21dea5d Opened create, createStillRingsArchetype and declareStillRings. -->

The still rings family declares a beam on two braced posts, two cables, straps and wooden rings, a pivot hinge per ring and a grip per ring. The hinges state travel limits, not motion.

`create` delegates to `packages/archetypes/src/internal/suspended-apparatus/createStillRingsArchetype.ts#createStillRingsArchetype`, which draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, declares with `packages/archetypes/src/internal/suspended-apparatus/declareStillRings.ts#declareStillRings` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The posts' height, the ring's centre-line radius, its outer edge, its inner edge and the rings' stations are laws over the drawn figures, read by `AutoMovieCoreModelCompiler.derive`. The tube radius, half the rim's thickness, and the grip's drop below each ring's centre are such laws too. The torus, the cables' runs between strap and beam, and the masses are the compiler's.
