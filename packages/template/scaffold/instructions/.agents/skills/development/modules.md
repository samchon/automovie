# Modules

Give each module explicit inputs and outputs, and any state outside motion an explicit owner.

Use the installed packages' documented units, frames, ranges and defaults. Handle refusals at the input or decision that caused them.

## How the parts work together

Compose an entity's fragments into capabilities named for what it does and to whom.

Compose each person's performance from their prepared body, recorded proficiency and scene targets.

Scenes, films and catalog cases compose capabilities and consequences. Keep calculations, constants, geometry, law imports and runtime selection with their owners. When a catalog case verifies a scene's capability, use the same capability and parameter kinds in both.

Use [time sampling](../motion/frame-evaluation.md#sampling) for scheduled motion. Derive every random stream from the film's seed. Start a continuation from the prior film's final state snapshots.

## One module

Use one definition per subject or action, and vary it through parameters or a seed. Extend the definition when it lacks a parameter a use needs.

## Places

Build a place as [environments](../3d-modeling/environments.md) sets out. Cite its items' named frames for entrances, seats and other motion targets. Keep the production's dimensions and scene-specific selections in its set source.

Actors who use overlapping floors or cross between supports cite the walkable surfaces they stand on in their staged support windows. Check the assembled scene and its contacts with the production's own capture.

## Shots and films

In `src/subjects.ts`, export `subjects` through `AutoMovieRenderFilm.subjects(films, AutoMovieMotionHumanVerdictInspection.read, AutoMovieMotionHumanVerdictInspection.readPreparedMotion)`. Verify that a registered shot with human motion exposes its prepared findings and verdicts to the inspector. Keep both readers when customizing registration.

<!-- @reference `AutoMovieCoreShot.defineShot` and `AutoMovieCoreShotContract.compileDefinedShot` in `@automovie/core`, `IAutoMovieCoreShotRuntime`'s `frameFormat` in `@automovie/interface`, and `AutoMovieRenderFlame.prepare`, `AutoMovieRenderSurfaceGraphic.prepare` and `IAutoMovieRenderFilmProduction` in `@automovie/render`. -->

Define each shot with `AutoMovieCoreShot.defineShot` from the place's prepared stage, and compile it with `AutoMovieCoreShotContract.compileDefinedShot`. Give the runtime's `frameFormat` the film's `fps`, `width` and `height`.

Mount a shot's flames with `AutoMovieRenderFlame.prepare` and its surface graphics with `AutoMovieRenderSurfaceGraphic.prepare`. Call the graphics' `renderFeeds` with the film's `optics` from the film's `beforeDraw`, or its feed layers stay empty.

Give a film whose `playback` has a transition a `seekShot` member.

## Shared modules

Move modules that workspace productions share to `packages/<name>`, and import them from there. A standalone production keeps its modules in `src`.

Pass facts that vary by production as constructor inputs or parameters. Each consumer supplies and cites its own settings or brief facts. Keep unit tests with the shared module.

## Documenting source

Write doc comments under the [writing rules](../prompting/documentation.md).

Beside each authored value and relied-on default, name the fact or decision it realizes. Explain a staging choice that changes how a beat reads at the source that owns it. Cite the beat anchor and any governing study. For fixed text without an anchor, cite the scene file and identify the passage. Refer to that decision from dependent values.

Document what a caller must supply, which effects and failures to expect and where the module checks its assumptions. Give units, frames and clock origins for numerical inputs. Show non-obvious usage with an example from an actual caller.
