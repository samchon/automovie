# packages/archetypes/src/props/equipment/AutoMovieArchetypeSwimFin.ts#AutoMovieArchetypeSwimFin.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSwimFin.ts#AutoMovieArchetypeSwimFin.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSwimFin.ts#AutoMovieArchetypeSwimFin.create #9949de3 Opened the public method, createSwimFinArchetype, its band table and the archetype constructor. -->

A swim fin is an Archetype family. The method declares a foot pocket box and a blade box, their two placements, the blade surface, an ankle socket and rubber mass, and returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. It declares no motion.

`internal/wearable-geometry/createSwimFinArchetype.ts#createSwimFinArchetype` builds the declaration. `SWIM_FIN_UNITS` and `SWIM_FIN_BANDS` are data; each band is recorded by `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` or `#AutoMovieArchetypeBand.of` through `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. Every number in the parts is a written constant or the drawn width and length as they are, so the helper computes nothing.

`AutoMovieCoreModelCompiler.draw`, the Model compiler, settles the three dimensions. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the parts to `AutoMovieCoreModelCompiler.compile` for placement and contact frames. The fin's constructor then asks `AutoMovieCoreCompiledModel.prepare` for a reader, `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` for the pose at rest, and `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` for copies of the pocket and blade's mass and site data.
