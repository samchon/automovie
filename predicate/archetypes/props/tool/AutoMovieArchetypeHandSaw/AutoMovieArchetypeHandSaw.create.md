# packages/archetypes/src/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.create #8a4ad40 Opened create, createHandSawArchetype, drawHandTool, the saw constants and the archetype compile path. -->

`create` declares a hand saw: blade, transverse handle, two heel cheeks, their connections, the `grip`, the tooth ledge as `face` and the mass. It is a family function without motion and returns `IConstruction`.

Its one call is `packages/archetypes/src/internal/hand-tool-geometry/createHandSawArchetype.ts#createHandSawArchetype`, which draws overall length, blade, grip thickness and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) from `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The handle's radius, the cheeks' radius, how far inside the handle's ends they start on either side, the handle's height below the blade and the half length its axis turns toward are each a law given to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The compiler turns and seats the handle from the declared facing, joins the cheeks and computes meshes, mass and frames.
