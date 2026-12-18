# packages/archetypes/src/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create #63d1e3f Opened create, createHammerArchetype, drawHandTool, declareToolHandle, the hand tool bands and the archetype compile path. -->

`create` is an archetype family that declares a hammer: the shaft, the steel head seated on it, the butt `grip`, the head `face` and the mass. It has no motion and returns `IConstruction`.

It calls `packages/archetypes/src/internal/hand-tool-geometry/createHammerArchetype.ts#createHammerArchetype`, which draws from what `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool` names with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), asks `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle` for the handle and its hold, and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The shaft's length (the drawn length less the head's three centimetres) and the held run, which is that length but never more than 0.12 m, are laws that `declareToolHandle` hands to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The hold's centre, half that run from the butt, and the radius, half the grip's thickness, are laws given to the same `derive`. Seating the head, the meshes, mass properties and frames are the compiler's.
