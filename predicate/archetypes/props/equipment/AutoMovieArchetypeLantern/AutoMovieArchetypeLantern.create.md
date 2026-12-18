# packages/archetypes/src/props/equipment/AutoMovieArchetypeLantern.ts#AutoMovieArchetypeLantern.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLantern.ts#AutoMovieArchetypeLantern.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLantern.ts#AutoMovieArchetypeLantern.create #3547952 Opened the public method, createLanternArchetype, drawLight, the light bands, the lantern estimates, the globe top figure and the archetype constructor. -->

The hurricane lantern is an Archetype family. The method declares a fount, a translucent globe, a cap and three bail wires as struts, a hook grip, a hanging point, an upward burner socket and composite mass, and returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. The bail is fixed; no motion is declared.

`internal/practical-lighting/createLanternArchetype.ts#createLanternArchetype` calls `internal/practical-lighting/drawLight.ts#drawLight`, which writes the draw request for the chosen light kind. `LIGHT_BANDS` records read ranges through `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. `LIGHT_LANTERN_ESTIMATES` and `LIGHT_GLOBE_TOP` are family figures. Radii are halves of drawn or stated diameters.

`AutoMovieCoreModelCompiler.draw` settles the six dimensions. `AutoMovieCoreModelCompiler.derive` adds the fount to the globe height for the crown and lowers the raised height by the wire radius for the bail line; both are Model compiler operations.

Finally `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` gives the struts and sites to `AutoMovieCoreModelCompiler.compile`. A lantern object is then wired to `AutoMovieCoreCompiledModel.prepare`, to `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` for its standing pose, and to `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` for the recorded mass and sockets.
