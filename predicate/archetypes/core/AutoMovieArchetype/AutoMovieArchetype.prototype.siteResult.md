# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.siteResult

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.siteResult

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.siteResult #7252880 Opened the method and the contact lookup chain. -->

The recoverable site read. It returns an admission of `IAutoMovieTransform`.

It calls `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult`, a lookup by id with a refusal listing the declared ids. When the contact exists it hands the archetype's name, the contact and the two coordinates to `@automovie/core#AutoMovieCoreCompiledModel.site`: model compiler, which maps the coordinates over the extent and refuses values outside 0 to 1. The method only chooses between the two results.
