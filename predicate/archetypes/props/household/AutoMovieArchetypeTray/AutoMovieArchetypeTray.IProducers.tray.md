# packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.tray

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.IProducers.tray

The tray family declares the serving tray factory under `PRODUCERS.tray`. Its getter returns `AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create` as a function yielding `AutoMovieArchetype.IConstruction` with serving tray contacts and dimensions. The lookup calls no helper and requires no model compiler work. Construction starts only when the caller invokes the returned factory.
