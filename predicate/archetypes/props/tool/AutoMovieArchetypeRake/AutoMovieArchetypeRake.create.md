# packages/archetypes/src/props/tool/AutoMovieArchetypeRake.ts#AutoMovieArchetypeRake.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeRake.ts#AutoMovieArchetypeRake.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeRake.ts#AutoMovieArchetypeRake.create #6356f4c Opened create, createRakeArchetype, the rake bands and units and the archetype compile path. -->

An archetype family for a garden rake or a hoe: head, tines or blade, handle, their connections, the `face` surface, the two-hand `shaft` bar and a steel mass shared among the parts. No motion; returns `IConstruction`.

`create` forwards to `packages/archetypes/src/internal/hand-tool-geometry/createRakeArchetype.ts#createRakeArchetype`, which draws kind, length, width and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

A rake stands on its tines with its head on the origin. A hoe stands on its blade's lower edge, so its head is raised by the fixed difference of the blade and head heights, and the handle still ends at the drawn `length`.

The length of the handle above the head is a law given to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The rest of the arithmetic is on the fixed head, tine and handle sizes; the kind only picks between two constants. The compiler seats the parts, splits the mass by the declared shares and computes meshes and frames.
