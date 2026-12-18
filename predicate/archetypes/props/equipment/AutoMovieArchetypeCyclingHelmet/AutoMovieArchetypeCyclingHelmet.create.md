# packages/archetypes/src/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create #f5be0ae Opened the function, createCyclingHelmetArchetype with its local helpers, drawWearable, the shell constants, the Core law evaluator and AutoMovieArchetype.compile. -->

A cycling helmet family. It declares a cap loft and a walled shell loft from stated cross sections, the `hold`, `brace` and `wear` sites and the mass, and returns `AutoMovieArchetype.IConstruction`. It holds no motion.

`create` forwards to `packages/archetypes/src/internal/wearable-geometry/createCyclingHelmetArchetype.ts#createCyclingHelmetArchetype`, which calls:

- `packages/archetypes/src/internal/wearable-geometry/drawWearable.ts#drawWearable`, data only: it names the wearable bands of the helmet in a draw request.
- `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for width, height, depth and mass.
- `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for every length that follows from a drawn one: the seat one shell below the top, the slope's share of the rim at the seat, the heights of the sections, each section's two radii outside and inside the shell, the side sites' place and the side wall's normal. The file's local `rise`, `radius` and `lean` only state those laws and call it.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler).

The remaining arithmetic is between the family's own constants, which form the laws' coefficients. Lofting, the meshes, the site frames and the mass properties are computed by the model compiler.

The helmet that returns is assembled by the constructor of `core/AutoMovieArchetype.ts#AutoMovieArchetype` from Core's compiled props. Its parts and contacts are those of the rest pose that the reader from `AutoMovieCoreCompiledModel.prepare` reports (model compiler), read through `readArchetypeOperation`; `createArchetypeBody` copies the physical record.
