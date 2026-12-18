# packages/archetypes/src/props/equipment/AutoMovieArchetypeToothbrush.ts#AutoMovieArchetypeToothbrush.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeToothbrush.ts#AutoMovieArchetypeToothbrush.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeToothbrush.ts#AutoMovieArchetypeToothbrush.create #d56ea1c Opened the function, createToothbrushArchetype, drawCareItem, the Core derive entry and AutoMovieArchetype.compile. -->

A toothbrush family. It declares a handle strut, a bristle head box joined at the handle's far end, a `grip` and a `face` contact site and the mass, material and sound of the object, and it returns `AutoMovieArchetype.IConstruction`. It declares no motion.

The method only forwards to `packages/archetypes/src/internal/handheld-accessories/createToothbrushArchetype.ts#createToothbrushArchetype`. That helper reaches:

- `packages/archetypes/src/internal/handheld-accessories/drawCareItem.ts#drawCareItem`, which arranges the personal-care bands and catalogue figures into the draw request. It maps tables of data and computes no dimension.
- `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), which admits or draws length, width and mass.
- `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler), which evaluates the two stated laws: the handle's run, the drawn length less the constant head, and the head's height, 1.6 times the drawn width.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler) and wraps the compiled result or passes its refusals through.

Half the drawn width, the handle's radius and the height of its axis above the floor, is one law that `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` passes to that same `derive`. The meshes, the placement of the head, the site frames and the mass properties come from the model compiler.

Past `compile`, the toothbrush's `core/AutoMovieArchetype.ts#AutoMovieArchetype` constructor asks `AutoMovieCoreCompiledModel.prepare` (model compiler) for a reader, takes its rest pose through `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and copies the compiled mass and contact records with `model-assembly/createArchetypeBody.ts#createArchetypeBody`. Neither derives a value.
