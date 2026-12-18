# packages/archetypes/src/props/tool/AutoMovieArchetypeForestAxe.ts#AutoMovieArchetypeForestAxe.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeForestAxe.ts#AutoMovieArchetypeForestAxe.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeForestAxe.ts#AutoMovieArchetypeForestAxe.create #569ed24 Opened create, createForestAxeArchetype, drawLongImplement, the head and hickory constants and the archetype compile path. -->

`create` declares a forest axe standing on its head: the head, the handle, their connection, the `face`, `edge`, `strike`, `point`, `shaft` and `grip` sites and the mass. It is a family function with no motion and returns `IConstruction`.

Its only call is `packages/archetypes/src/internal/hand-tool-geometry/createForestAxeArchetype.ts#createForestAxeArchetype`. That draws from the description `packages/archetypes/src/internal/hand-tool-geometry/drawLongImplement.ts#drawLongImplement` writes with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the model compiler.

The handle's radius is not computed here: it is declared as solved after the head, from solid hickory and the remaining mass. The length of the bare handle that the `shaft` bar covers is a law given to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. Seating the head flush, the apertures taken from the solved handle, the meshes and the mass properties are the compiler's work.
