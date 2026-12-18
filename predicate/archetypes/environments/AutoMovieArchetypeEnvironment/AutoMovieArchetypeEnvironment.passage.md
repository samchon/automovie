# packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage #0000000 Opened the public file, declareEnvironmentPassage with readAnchor and declareForm, and its two constants. -->

`passage` returns a module that declares a bridge, ramp or flight of stairs between two named anchors as `IAutoMovieEnvironmentPassage`. It computes no run, rise or slope.

The module calls `packages/archetypes/src/internal/environment-declaration/declareEnvironmentPassage.ts#declareEnvironmentPassage`, which:

- reads each end's anchor name with `readAnchor` and lists the ends to be fitted into an opening;
- states the form with `declareForm`: the slab thickness (`packages/archetypes/src/internal/environment-declaration/SPAN_THICKNESS.ts#SPAN_THICKNESS`), the slope limit if given, or the step count between 2 and `packages/archetypes/src/internal/building-access/STAIRS_STEPS.ts#STAIRS_STEPS`;
- copies the width, headroom and finish.

The environment compiler resolves the anchors and computes the span, the step sizes, the geometry, the support and the route.
