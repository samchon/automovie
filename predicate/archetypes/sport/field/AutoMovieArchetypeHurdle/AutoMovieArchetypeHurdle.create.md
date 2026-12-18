# packages/archetypes/src/sport/field/AutoMovieArchetypeHurdle.ts#AutoMovieArchetypeHurdle.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeHurdle.ts#AutoMovieArchetypeHurdle.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeHurdle.ts#AutoMovieArchetypeHurdle.create #22167dc Opened create, createHurdleArchetype, declareHurdle and the height band helper. -->

This family function declares a track hurdle: two feet, the uprights joined from each foot to the underside of the bar, the top bar, its ledge and grip sites, and the mass. It returns the compiled `IConstruction`.

Its whole body is a call of `packages/archetypes/src/internal/track-apparatus/createHurdleArchetype.ts#createHurdleArchetype`: draw by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` within the race's bands, declaration by `packages/archetypes/src/internal/track-apparatus/declareHurdle.ts#declareHurdle`, and compilation by `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. The race heights in those bands are data that `packages/archetypes/src/internal/track-apparatus/hurdleHeightBand.ts#hurdleHeightBand` writes once from the rule's constants.

The only placement that follows a drawn figure, how far each upright stands from the middle, is an `AutoMovieCoreModelCompiler.derive` law over the drawn width. The uprights' lengths are not written at all, since the compiler runs each strut between the two anchors it resolves.
