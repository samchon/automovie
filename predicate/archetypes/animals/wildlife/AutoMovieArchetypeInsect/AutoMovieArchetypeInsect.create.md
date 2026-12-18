# packages/archetypes/src/animals/wildlife/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.create

## @evidence ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.create #f25da9f Opened create, createInsect, declareInsect, INSECT_BANDS and INSECT_UNITS. -->

Constructs the honey bee. The entry supplies an empty parameter record when none is given and returns an `IConstruction`.

It delegates to `packages/archetypes/src/internal/insect-geometry/createInsect.ts#createInsect`. The drawn length and mass come from `@automovie/core#AutoMovieCoreModelCompiler.draw` over `insect-geometry/INSECT_BANDS.ts` with `INSECT_UNITS`. `insect-geometry/declareInsect.ts#declareInsect` states the bee, and `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` builds it through the model compiler.

The declaration holds two spheres, a revolved abdomen outline, struts for six legs and two antennae, four extruded wing plates, connections and two wing hinges with their travels. Coordinates in it are the bee's own outline written as shares of its drawn length, including each knee's place midway between hip and foot along the body. Meshes, placements, volumes, inertia and hinge frames are all computed by the model compiler.
