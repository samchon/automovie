# packages/archetypes/src/sport/equipment/AutoMovieArchetypeLariat.ts#AutoMovieArchetypeLariat.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLariat.ts#AutoMovieArchetypeLariat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLariat.ts#AutoMovieArchetypeLariat.create #a072e57 Opened the function, createLariatArchetype, declareLariat, LARIAT_BANDS, LARIAT_UNITS, LARIAT_HONDO, LARIAT_COIL, LARIAT_COIL_SLACK, LARIAT_SEGMENTS, AutoMovieArchetypeBand, AutoMovieArchetypeUnits, createArchetypeBand and the archetype compile path. -->

The family declares a roper's catch rope lying open on the floor: a loop torus, the hondo and spoke struts, and a coil whose turns take up the rope left over, with holds for both hands, the eye, the loop's centre and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createLariatArchetype.ts#createLariatArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws rope length, rope diameter, loop, spoke and mass from `LARIAT_BANDS` in `LARIAT_UNITS`, family data recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/sport-implements/declareLariat.ts#declareLariat` builds the declaration. The tube radius, the loop's radius, the hondo's far end, the hand's place and the hondo radius and hand apertures are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The coil names the rope's length and the parts already using it, and the compiler counts its turns.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), then `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the returned object.

Torus and strut geometry, the coil's winding and the inertia belong to the model compiler.
