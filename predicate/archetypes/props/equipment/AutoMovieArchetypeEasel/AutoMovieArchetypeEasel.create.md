# packages/archetypes/src/props/equipment/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.create #7891799 Opened the function, createEaselArchetype, EASEL_SIZE, readArchetypeOperation, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

An easel family with its canvas. Two legs, a ledge and the canvas with their connections, the `canvas` painting surface and a wooden mass make the declaration, and the compiled `AutoMovieArchetype` is returned. Painting is not part of it.

The method calls `packages/archetypes/src/internal/handheld-accessories/createEaselArchetype.ts#createEaselArchetype`. It takes width, height, centre height and mass from `handheld-accessories/EASEL_SIZE.ts#EASEL_SIZE`, so the leg length, the ledge width and the legs' half spacing are sums over constants that nothing outside the family can change. `AutoMovieArchetype.compile` sends the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler) and builds the object, whose constructor reads Core's prepared pose (`AutoMovieCoreCompiledModel.prepare`) and copies the body with `createArchetypeBody`; `readArchetypeOperation` passes on the value or the refusal. Meshes, stacking, the surface frame and mass properties come from the compiler.
