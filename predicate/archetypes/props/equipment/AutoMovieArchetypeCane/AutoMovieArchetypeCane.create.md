# packages/archetypes/src/props/equipment/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCane.ts#AutoMovieArchetypeCane.create #e11971f Opened the public method, createCaneArchetype, drawMobilityAid, the cane bands and the archetype constructor. -->

An offset walking cane is an Archetype family: two struts for shaft and handle, a power grip along the handle, a floor tip surface and composite mass, returned as `AutoMovieArchetype.IConstruction<Affordance, Dimension>`. It declares no gait or motion.

`internal/mobility-aid-geometry/createCaneArchetype.ts#createCaneArchetype` calls `internal/mobility-aid-geometry/drawMobilityAid.ts#drawMobilityAid`, which writes the draw request by mobility-aid kind. `CANE_BANDS` records sourced ranges through `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`; `CANE_HANDLE` and `mobilityAidConstructionMetal` are data. The tube radius is asked of `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, a law of one half-factor term that `AutoMovieCoreModelCompiler.derive` (model compiler) evaluates.

The Model compiler does the rest of the arithmetic. `AutoMovieCoreModelCompiler.draw` settles height, diameter and mass, and `AutoMovieCoreModelCompiler.derive` gives the shaft's top, a radius under the cane's height, and the handle grip's length.

`core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` submits the struts to `AutoMovieCoreModelCompiler.compile`. For the returned cane, `AutoMovieCoreCompiledModel.prepare` makes the pose reader, `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` reads the rest pose and `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` hands over the mass and the two sites.
