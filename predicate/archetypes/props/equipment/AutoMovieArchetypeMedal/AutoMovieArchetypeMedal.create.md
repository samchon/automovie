# packages/archetypes/src/props/equipment/AutoMovieArchetypeMedal.ts#AutoMovieArchetypeMedal.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMedal.ts#AutoMovieArchetypeMedal.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMedal.ts#AutoMovieArchetypeMedal.create #12bc7b7 Opened the function, createMedalArchetype, its band and unit tables and AutoMovieArchetype.compile. -->

A ribbon medal family: a ribbon box, a disc drawn as a short strut under it, the ribbon's hanging connection, a `hold` pinch and a rear `wear` socket, with the whole mass in steel. It returns `AutoMovieArchetype.IConstruction` and states no motion.

`create` passes its two arguments to `packages/archetypes/src/internal/wearable-geometry/createMedalArchetype.ts#createMedalArchetype`. That function calls `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) over `MEDAL_BANDS` and `MEDAL_UNITS`, which admits or draws disc diameter, ribbon length and mass; then `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which passes the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler).

The drawn ribbon length is the box's height as it is. The disc's radius and the drop of its centre below the ribbon's lower face are half the drawn diameter, positive and negative; `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` states each as a law for `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler). The other figures are the family's constants, and every placement is an anchor on the ribbon or disc, which the compiler resolves along with the mesh and mass properties.

What follows the medal's compilation is bookkeeping: the archetype constructor in `core/AutoMovieArchetype.ts` keeps the compiled props, obtains a pose reader from `AutoMovieCoreCompiledModel.prepare` (model compiler), unwraps its rest pose with `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and takes a copy of the body record from `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
