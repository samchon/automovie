# packages/archetypes/src/sport/equipment/AutoMovieArchetypeKendoArmour.ts#AutoMovieArchetypeKendoArmour.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeKendoArmour.ts#AutoMovieArchetypeKendoArmour.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeKendoArmour.ts#AutoMovieArchetypeKendoArmour.create #74b71f4 Opened the function, createKendoArmourArchetype, declareKendoArmour, KENDO_ARMOUR_BANDS, KENDO_ARMOUR_UNITS, KENDO_ARMOUR_PAD, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

One family declares each of the four bogu pieces: the men's shell, grille and flaps, the do plate, the kote mitten and cuff, and the tare belt and flaps, each with its wear socket, struck surfaces and mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createKendoArmourArchetype.ts#createKendoArmourArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the kind and draws width, height, depth and mass from that kind's row of `KENDO_ARMOUR_BANDS`, all estimates recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/sport-implements/declareKendoArmour.ts#declareKendoArmour` builds the declaration. Every proportion of a drawn width, height or depth, and the hand's place a padding inside the mitten's back, is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), as are the sphere and cuff radii. The padding thickness is a constant.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the returned instance.

The pieces' placement on the wearer's frame, the normals the struck surfaces face and the inertia are computed by the model compiler.
