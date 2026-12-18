# packages/archetypes/src/sport/equipment/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.create #5ff1d20 Opened create, createBaseballBatArchetype, declareBaseballBat, the club build constants and the archetype compile path. -->

`create` is an archetype family for a wooden bat: knob, handle, three taper steps and barrel, the two-hand `grip` with its halves, the `strike` surface and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/stage-prop-geometry/createBaseballBatArchetype.ts#createBaseballBatArchetype`. That has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) select one of the four measured profiles and the free diameters, calls `packages/archetypes/src/internal/stage-prop-geometry/declareBaseballBat.ts#declareBaseballBat`, and passes the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Where the handle ends, where each step and the barrel begin and end and how thick each step is are laws given to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The hands' run is the shorter of 0.25 m and the handle above the knob; it, its half and the two hands' centres are the same law with `most`, so the compiler takes the minimum. The barrel's and handle's radii are half diameters that `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` passes to the same `derive`. The declaration's helpers only write terms, struts and site records. Geometry, mass properties and frames are computed by the model compiler.
