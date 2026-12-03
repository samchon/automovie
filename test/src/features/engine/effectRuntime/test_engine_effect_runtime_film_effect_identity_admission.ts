import { AutoMovieEngineEffect } from "@automovie/engine";
import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieFilmTimeline,
  IAutoMovieWorldDesign,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { filmEffectCue } from "../../internal/filmEffectCue";
import { filmEffectIdentity } from "../../internal/filmEffectIdentity";
import { filmEffectRecipe } from "../../internal/filmEffectRecipe";
import { filmEffectTimeline } from "../../internal/filmEffectTimeline";
import { filmEffectWorld } from "../../internal/filmEffectWorld";
import { filmEffectZone } from "../../internal/filmEffectZone";
import { throwsError } from "../../internal/predicates";

/**
 * Film-effect ID admission reads unreferenced catalog entries once and keeps
 * the first refusal when a cue violates more than one condition.
 *
 * Scenarios:
 *
 * 1. Append 24 unused recipes and zones to a two-cue film's world. The new
 *    IDs are read once each, and both compiled effect digests stay equal.
 * 2. A repeated cue with an invalid duration fails cue validation first.
 * 3. A repeated valid cue with an unknown zone fails uniqueness first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the actual film input, the catalog reads, the digest comparison and the two competing refusal conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public materialization with real world catalogs, two distinct referenced zones and the malformed or unresolved repeat cases.
 * @evidence contracts/development/testing.md#independent-expectations No cue refers to an appended entry, so each added ID serves only catalog admission. Unreferenced data stays out of both runtime digests. The refusal messages distinguish cue validation and uniqueness from zone resolution.
 */
export function test_engine_effect_runtime_film_effect_identity_admission(): void {
  const timeline: IAutoMovieFilmTimeline = filmEffectTimeline();
  const world: IAutoMovieWorldDesign = filmEffectWorld();
  function materialize(
    source: IAutoMovieWorldDesign,
    effects: IAutoMovieFilmTimeline["tracks"]["effects"] = timeline.tracks.effects,
  ): IAutoMovieCompiledFilmEffect[] {
    return AutoMovieEngineEffect.materializeProductionFilmEffects({
      identity: filmEffectIdentity(timeline),
      frameRate: 24,
      world: source,
      effects,
    });
  }
  const ordinary: IAutoMovieCompiledFilmEffect[] = materialize(world);
  const count: number = 24;
  let recipeReads: number = 0;
  let zoneReads: number = 0;
  for (let index: number = 0; index < count; ++index) {
    const recipe: IAutoMovieEffectRecipe = {
      ...filmEffectRecipe(),
      get id(): string {
        ++recipeReads;
        return `unused-recipe-${index}`;
      },
    };
    const zone: IAutoMovieWorldEffectZone = {
      ...filmEffectZone(`unused-zone-${index}`),
      get id(): string {
        ++zoneReads;
        return `unused-zone-${index}`;
      },
    };
    world.effectRecipes.push(recipe);
    world.effectZones.push(zone);
  }
  const expanded: IAutoMovieCompiledFilmEffect[] = materialize(world);
  TestValidator.equals(
    "unused recipe and zone ID reads",
    [recipeReads, zoneReads],
    [count, count],
  );
  TestValidator.equals(
    "the unused catalog entries do not affect the runtimes",
    expanded.map((runtime): string => runtime.digest),
    ordinary.map((runtime): string => runtime.digest),
  );
  TestValidator.predicate(
    "cue domain validation precedes duplicate ID admission",
    throwsError(
      (): IAutoMovieCompiledFilmEffect[] =>
        materialize(world, [
          filmEffectCue(),
          filmEffectCue({ startFrame: 30, durationFrames: 0 }),
        ]),
      'Film effect cue "mist" has an invalid recipe, frame interval, or intensity.',
    ),
  );
  TestValidator.predicate(
    "duplicate ID admission precedes zone resolution",
    throwsError(
      (): IAutoMovieCompiledFilmEffect[] =>
        materialize(world, [
          filmEffectCue(),
          filmEffectCue({ startFrame: 30, zone: "nowhere" }),
        ]),
      'Film effect cue id "mist" must be unique.',
    ),
  );
}
