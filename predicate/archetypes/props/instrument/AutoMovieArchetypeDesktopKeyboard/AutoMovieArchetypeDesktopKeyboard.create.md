# packages/archetypes/src/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create #603c5c3 Opened create, createDesktopKeyboardArchetype, drawKeyboardHardware, declareKeyboard, the model rows and key rows and the archetype compile path. -->

`create` declares a full-size desktop keyboard. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createDesktopKeyboardArchetype.ts#createDesktopKeyboardArchetype`. Followed to the end:

- `drawKeyboardHardware` lists the manufacturer models, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one whole.
- `declareKeyboard` states the board and each key's surface from the constant pitch, margin and row table; the key field's width goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
