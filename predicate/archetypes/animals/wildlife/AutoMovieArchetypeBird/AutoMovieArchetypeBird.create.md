# packages/archetypes/src/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create #1e6b8b6 Opened create, createBird, declareBird, BIRD_BANDS and BIRD_UNITS. -->

The pigeon family's entry. It passes parameters, or an empty record, and the seed on, and returns the construction of the standing bird.

Its one call is `packages/archetypes/src/internal/bird-geometry/createBird.ts#createBird`. That function draws length, span and mass with `@automovie/core#AutoMovieCoreModelCompiler.draw` from `bird-geometry/BIRD_BANDS.ts` in the units of `BIRD_UNITS`, hands the result to `bird-geometry/declareBird.ts#declareBird`, and builds it with `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. Drawing and building are the model compiler's.

`declareBird` is a declaration of type `IAutoMovieModelDeclaration`: named solids, anchors that say which ends meet, struts for neck, bill and legs given by anchors with `turn` and `reach`, extruded hand wings, ball joints at knee, hock and foot, hinges at shoulder and wrist, and two foot effectors. The figures it writes follow from this bird's own drawn length and span, such as bone lengths scaled to Johnston's measurements and the chord from the published aspect ratio. No vertex, joint frame, mass property or ground contact is computed by the family.
