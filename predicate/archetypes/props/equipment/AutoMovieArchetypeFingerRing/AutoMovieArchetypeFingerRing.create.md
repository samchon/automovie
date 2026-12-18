# packages/archetypes/src/props/equipment/AutoMovieArchetypeFingerRing.ts#AutoMovieArchetypeFingerRing.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFingerRing.ts#AutoMovieArchetypeFingerRing.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFingerRing.ts#AutoMovieArchetypeFingerRing.create #2204211 Opened the function, createFingerRingArchetype, its band, unit and piece tables, the Core derive evaluator and AutoMovieArchetype.compile. -->

A plain ring family. It declares one torus of round wire, its connection to the origin, the `wear` socket, the `hold` pinch and a steel mass, and returns `AutoMovieArchetype.IConstruction`. There is no motion in it.

The body is one call to `packages/archetypes/src/internal/wearable-geometry/createFingerRingArchetype.ts#createFingerRingArchetype`, which hands `FINGER_RING_BANDS` and `FINGER_RING_UNITS` to `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for circumference, wire and mass, and asks `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for the centreline radius: the inner circumference over a full turn plus half the wire. The finished declaration goes to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, and so to `AutoMovieCoreModelCompiler.compile` (model compiler).

The tube's radius, half the drawn wire diameter, is a law that `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes for the same `derive`. The torus mesh, the site frames and the mass properties are the compiler's.

On success the ring is built by `core/AutoMovieArchetype.ts#AutoMovieArchetype`'s constructor, which only prepares Core's reader (`AutoMovieCoreCompiledModel.prepare`, model compiler), reads the pose with no joint set through `readArchetypeOperation`, and lets `createArchetypeBody` copy the mass, centre and contact entries.
