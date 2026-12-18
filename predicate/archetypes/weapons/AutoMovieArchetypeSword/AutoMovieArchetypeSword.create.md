# packages/archetypes/src/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create #03f6cf1 Opened the function, createSwordArchetype, declareSword, its data tables and AutoMovieArchetype.compile. -->

A stage blade prop whose kind selects the catalogued or free sizes of a blade, guard, grip and pommel.

`packages/archetypes/src/internal/stage-prop-geometry/createSwordArchetype.ts#createSwordArchetype` hands kind, record and bands to `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), reading `SWORD_MODELS`, `SWORD_BANDS` and `SWORD_UNITS` (data). `declareSword.ts#declareSword` declares the four bodies, joinery, contact sites and a balance requirement; the grip length, the mean blade width and its half are laws evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler). The balance itself is solved by `AutoMovieCoreModelCompiler.compile`, reached through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which returns `AutoMovieArchetype.IConstruction`.
