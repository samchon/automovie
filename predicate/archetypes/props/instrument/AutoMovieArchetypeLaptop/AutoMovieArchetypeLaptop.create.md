# packages/archetypes/src/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create #d6de339 Opened create, createLaptopArchetype, drawKeyboardHardware, declareLaptop, declareKeyboard, the model rows and the archetype compile path. -->

`create` declares a laptop whose lid turns on a hinge. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createLaptopArchetype.ts#createLaptopArchetype`. Followed to the end:

- `drawKeyboardHardware` lists the two read sizes, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one.
- `declareLaptop` states the deck through `declareKeyboard`, the lid and its contacts, and the producer adds the hinge with its constant travel. The two lengths taken from the drawn width go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
