# packages/archetypes/src/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.create #4ccc428 Opened the function, createSkateboardArchetype, declareSkateboard, SKATEBOARD_BANDS, SKATEBOARD_MODELS, SKATEBOARD_UNITS, SKATEBOARD_ESTIMATES, AutoMovieArchetypeBand, AutoMovieArchetypeUnits, createArchetypeBand and the archetype compile path. -->

The skateboard family declares a deck box, two truck blocks and four wheel struts that the model stands on, contact sites for the rider's feet, the deck's ends and each wheel's line, and a mass. It states no motion; rolling and popping are not declared. The return is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createSkateboardArchetype.ts#createSkateboardArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one of the two read decks, whose figures in `SKATEBOARD_MODELS` are constants times an inch, and draws thickness, truck height, wheel diameter and mass from `SKATEBOARD_BANDS`, recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/sport-implements/declareSkateboard.ts#declareSkateboard` builds the declaration. The axle positions from the wheelbase, the hanger's width from the deck's width less two treads, the inset of the rear foot by a wheel radius and the wheel strut's radius are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The tread and baseplate sizes are family estimates.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), and `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the instance.

Standing on the wheels, the site frames and the inertia are the model compiler's.
