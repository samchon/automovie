# packages/archetypes/src/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create #c591549 Opened the public method, createInfusionStandArchetype, drawMobilityAid, the stand bands and the archetype constructor. -->

The infusion stand is an Archetype family: a nested base assembly of one leg and castor repeated round a circle, an outer and an inner tube, a pushing grip, a bag hook, a floor tip and two masses. It returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>` and declares no rolling.

`internal/mobility-aid-geometry/createInfusionStandArchetype.ts#createInfusionStandArchetype` calls `internal/mobility-aid-geometry/drawMobilityAid.ts#drawMobilityAid` for the draw request and writes the assembly. `INFUSION_STAND` and the tube colour are data, and `INFUSION_STAND_BANDS` records catalogue ranges through `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `#AutoMovieArchetypeBand.of` and `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The hub height and outer tube top are sums of the family's own constants, as are the constant tubes' and castor's radii. The outer tube's radius follows the drawn diameter, so `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` states it as a law for `AutoMovieCoreModelCompiler.derive` (model compiler).

`AutoMovieCoreModelCompiler.draw` settles height, diameter, width and mass. `AutoMovieCoreModelCompiler.derive` computes the legs' reach from the base width and takes the base's catalogue mass from the whole.

Repeating the leg round the circle and placing the parts happen in `AutoMovieCoreModelCompiler.compile`, called by `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. The finished stand reads its model with `AutoMovieCoreCompiledModel.prepare`, its rest pose with `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, and copies masses and sites through `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
