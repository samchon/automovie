import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieProficiency,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariationDraw } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanVariationDraw";
import { danceAsynchrony } from "../../../../../packages/motions/src/exercise/internal/danceAsynchrony";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { nclose } from "../../internal/nclose";

/** A dancer's skill and draw streams at a level and a seed. */
function dancer(
  level: IAutoMovieProficiency.Level,
  seed: string,
): Pick<IAutoMovieMotionHumanActionContext, "skill" | "random"> {
  const skill: IAutoMovieMotionHumanActionContext["skill"] = HumanSkill.resolve(
    { level },
    seed,
  );
  return {
    skill,
    random: (channel: string) =>
      HumanSkill.stream(skill, "a", "unit", 1, channel),
  };
}

/** Eight beats at 112 bpm, the first one period in, as an unlocked step's. */
const PERIOD: number = 60 / 112;
const BEATS: Pick<IAutoMovieMotionHumanDanceBeats, "at" | "count"> = {
  count: 8,
  at: (k: number): number => k * PERIOD,
};
const DURATION: number = 9 * PERIOD;

/**
 * `danceAsynchrony` makes a dancer's movement meet each score beat a seeded
 * anticipation early, larger for a novice; the dance law once played every
 * dancer on the exact beat grid, so another seed or another skill left a stock
 * dance take unchanged (campaign #4329, #4277).
 *
 * Scenarios, eight beats at 112 bpm:
 *
 * 1. The movement's start and end stay at the step's, and the two directions of
 *    the warp invert each other.
 * 2. A trained dancer meets every beat early, by the mean less or more at most
 *    two spreads.
 * 3. Another seed moves the meetings; at one seed a novice meets every beat
 *    earlier than a trained dancer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the fixed step ends, the early meetings and the seed and skill relations.
 * @evidence contracts/development/testing.md#behavioral-verification The checks read where the warped movement meets each score beat and where the step starts and ends.
 * @evidence contracts/development/testing.md#independent-expectations The beats are the grid k·60/112 s, the anticipation bounds are the skill's mean and spread, and the step's ends are its own unwarped seconds.
 */
export function test_motions_exercise_dance_asynchrony(): void {
  const trained: danceAsynchrony.IWarp = danceAsynchrony(
    dancer("trained", "one"),
    BEATS,
    DURATION,
  );

  // 1. Ends and inverse.
  TestValidator.predicate(
    "the warp keeps the step's ends and inverts itself",
    nclose(trained.performed(0), 0, 1e-12) &&
      nclose(trained.performed(DURATION), DURATION, 1e-12) &&
      [0.3, 1.1, 2.5, 4.4].every((s: number): boolean =>
        nclose(trained.score(trained.performed(s)), s, 1e-9),
      ),
  );

  // 2. Anticipation within its bounds, the trained level's smoothstep 20/27.
  const share: number = 20 / 27;
  const mean: number =
    danceAsynchrony.MEAN[0] +
    (danceAsynchrony.MEAN[1] - danceAsynchrony.MEAN[0]) * share;
  const spread: number =
    danceAsynchrony.SPREAD[0] +
    (danceAsynchrony.SPREAD[1] - danceAsynchrony.SPREAD[0]) * share;
  const reach: number = AutoMovieMotionHumanVariationDraw.TRUNCATE * spread;
  const early = (warp: danceAsynchrony.IWarp, k: number): number =>
    BEATS.at(k) - warp.performed(BEATS.at(k));
  const ks: number[] = Array.from(
    { length: BEATS.count },
    (_: unknown, i: number): number => i + 1,
  );
  TestValidator.predicate(
    "every beat is met early within two spreads of the mean",
    ks.every((k: number): boolean => {
      const a: number = early(trained, k);
      return a > 0 && a >= mean - reach - 1e-12 && a <= mean + reach + 1e-12;
    }),
  );

  // 3. Seed and skill.
  const other: danceAsynchrony.IWarp = danceAsynchrony(
    dancer("trained", "two"),
    BEATS,
    DURATION,
  );
  const novice: danceAsynchrony.IWarp = danceAsynchrony(
    dancer("novice", "one"),
    BEATS,
    DURATION,
  );
  TestValidator.predicate(
    "another seed moves the meetings and a novice anticipates more",
    ks.some(
      (k: number): boolean =>
        Math.abs(early(trained, k) - early(other, k)) > 1e-6,
    ) && ks.every((k: number): boolean => early(novice, k) > early(trained, k)),
  );
}
