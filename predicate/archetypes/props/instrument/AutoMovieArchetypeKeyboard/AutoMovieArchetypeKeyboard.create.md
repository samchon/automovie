# packages/archetypes/src/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.create #48be363 Opened create, createKeyboardArchetype, drawKeyboardHardware, declareKeyboard, declareLaptop, the model rows and key rows and the archetype compile path. -->

`create` declares a saved desktop keyboard or open laptop. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createKeyboardArchetype.ts#createKeyboardArchetype`. Followed to the end:

- `drawKeyboardHardware` lists the manufacturer models, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one whole.
- `declareKeyboard` states the board and each key's surface from the constant pitch, margin and row table; the key field's width goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `declareLaptop` adds the lid and its two contacts; the grasp's length goes through `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
