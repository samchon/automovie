# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.span

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.span

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.span #91cc36c Opened the method; its only call is Core's pose reader. -->

A read of one declared line. It returns an admission of `IAutoMovieCompiledModelPose.ILine`.

Its single call is `line` of the pose that `@automovie/core#AutoMovieCoreCompiledModel.prepare`'s reader produced. The model compiler computes the ends and the slack of the line at that pose and refuses unknown ids. The method holds no arithmetic and no branch.
