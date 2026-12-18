# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.donkey

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.donkey

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.donkey #e0242fd Opened the member, the PRODUCERS table, the bound producer and the equid declaration path it reaches. -->

`PRODUCERS.donkey` is `packages/archetypes/src/animals/domestic/AutoMovieArchetypeDonkey.ts#AutoMovieArchetypeDonkey.create`, bound by reference.

That producer hands `DONKEY_PROFILE` to `packages/archetypes/src/internal/equine-equipment/createEquidArchetype.ts#createEquidArchetype`, which draws the dimensions with `AutoMovieCoreModelCompiler.draw` and declares the body, tack and sites. Bone and ear fractions, girth, mass and every place that follows the animal are laws for `AutoMovieCoreModelCompiler.derive`, where the equid declaration often forms them through `model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, or anchors for `AutoMovieCoreModelCompiler.compile`; the member adds no arithmetic.
