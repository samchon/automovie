# Modules

Read the existing source and relevant installed APIs before implementing a capability. Pass the installed packages finite, in-range values as their JSDoc states; they trust their declared types and do not refuse a `NaN` or out-of-range number. Give each module explicit inputs, outputs and state ownership. Test what the module owns and verify the composition through its consumer.

## How the parts work together

Build each entity from its settings or brief facts. Compose fragments into capabilities that name what it does and to whom.

Use each person's prepared body, recorded proficiency and scene targets to [compose their performance](../motion/compose/composition.md).

Scenes, films and catalog cases compose capabilities and consequences. Keep calculations, constants, geometry, law imports and runtime selection with their owners.

Resolve one immutable schedule per film and evaluate each second from it. Derive all streams from one film seed. Start a continuation from the prior film's final state snapshots.

Use the same capabilities and parameter kinds in the catalog and screenplay. Reuse an accepted case only when its recorded inputs, conditions and versions match.

The object shell over a functional core is the production's own style; installed packages keep theirs.

## One module

Use one definition per subject or action. Vary it through parameters or a seed. Extend the definition when it lacks a required parameter.

## Places

Build a place as [Environments](../3d-modeling/environments.md) sets out, and cite its items' named frames for entrances, seats and other motion targets. Keep the production's dimensions and scene-specific selections in its set source.

Actors who use overlapping floors or cross between supports cite the appropriate walkable surfaces in their staged support windows. Check the assembled scene and its contacts with the production's own capture.

## Shots and films

<!-- @reference `AutoMovieEngineFilm.defineShot` and `AutoMovieEngineFilm.compileDefinedShot` in `@automovie/engine`, `IAutoMovieEngineShotRuntime`'s `frameFormat` in `@automovie/interface`, `AutoMovieRenderFlame.prepare` and `AutoMovieRenderSurfaceGraphic.prepare` in `@automovie/render`, and `IFilmProduction` in `src/IFilmProduction.ts`. -->

Supply the place's prepared stage to `AutoMovieEngineFilm.defineShot` and the prepared runtime records to `AutoMovieEngineFilm.compileDefinedShot`.

Give the runtime's `frameFormat` the film's `fps`, `width` and `height`. Without `fps`, moving camera paths are keyed at 24 frames per second.

After building a shot's scene, mount its flames with `AutoMovieRenderFlame.prepare` and its surface graphics with `AutoMovieRenderSurfaceGraphic.prepare`. Apply both whenever the film places that shot and dispose both with the film, as their JSDoc specifies.

A feed layer stays empty until the film's `beforeDraw` calls the graphics' `renderFeeds` with the film's `optics`.

Give a film whose `playback` sequence has a transition a `seekShot` member, because every picture inside a transition is refused without it. Its JSDoc in `src/IFilmProduction.ts` sets what it places, which second each member then reads and the seconds it is asked for.

## Shared modules

Move modules shared by workspace productions to `packages/<name>` and import them from there. A standalone production keeps its modules in `src`.

Pass facts that vary by production as constructor inputs or parameters. Keep unit tests with the shared module. Each consumer cites and supplies its own settings or brief facts.

## Documenting source

Answer each declaration's contracts in its doc comment. Beside each authored value and relied-on default, name the source fact or decision and explain how the value realizes it. Give one short composition example under [meaningful documentation](../contracts/development/common.md#meaningful-documentation).
