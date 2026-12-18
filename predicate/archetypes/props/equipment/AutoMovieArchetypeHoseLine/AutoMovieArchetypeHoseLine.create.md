# packages/archetypes/src/props/equipment/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.create #317c039 Opened the function, createHoseLineArchetype, HOSE_LINE_SIZE, readArchetypeOperation, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

A hose line family of one size. It declares the run of hose, its knuckle, the nozzle and bail, two bend joints and the bail hinge with their travels, the grips and outlet, and a mass, and returns the compiled `AutoMovieArchetype`. Flow and aiming over time are not declared.

It forwards to `packages/archetypes/src/internal/handheld-accessories/createHoseLineArchetype.ts#createHoseLineArchetype`. All lengths come from `handheld-accessories/HOSE_LINE_SIZE.ts#HOSE_LINE_SIZE` and the file's constants; the nozzle's start, the bend's station, the radii and the backup's place are arithmetic among those constants only. The helper compiles through `AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler), and unwraps with `readArchetypeOperation`. The archetype's constructor prepares Core's reader, reads the unbent pose (model compiler) and copies the body with `createArchetypeBody`.
