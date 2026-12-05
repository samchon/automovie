import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";
import { stream as humanSkillStream } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/stream";

/** A striking amplitude with Bril et al. 2010's scatter, metres. */
const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
  key: "strike.amplitude",
  novice: 0.3,
  elite: 0.4,
  unit: "m",
  source: { type: "cited", citation: "a test range" },
  scatter: [0.12, 0.03],
};

/** The seeds the spread is read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 40 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/**
 * A quantity is its declared range read at the performer's skill, moved by
 * the performer's style and the instance's scatter: monotone in skill,
 * bounded by the declared scatter, the same for the same seed, stable for one
 * performer across actions in its style, and reported with its basis.
 *
 * Scenarios, a striking amplitude from 0.3 m (novice) to 0.4 m (elite) with
 * a coefficient of variation of 12 % to 3 %:
 *
 * 1. Without scatter the value is the range at the skill: 0.3 at the novice,
 *    0.4 at the elite, rising monotonically through the levels.
 * 2. With scatter, over 40 seeds, every value lies within the truncated
 *    scatter (2 √0.5 + 2 √0.5 = 2.83 coefficients of the mean) and the
 *    novice's spread exceeds the elite's.
 * 3. The same seed and instance give the same value; another instance of the
 *    same action differs, as does another seed.
 * 4. The style draw is the performer's: two actions of one performer share
 *    the style part, so their values lie closer than two performers' on
 *    average over the seeds.
 * 5. A range whose scatter is all style (a trait) gives one performer the
 *    same value in two actions; one with no style differs between them.
 * 6. A repeat index draws each cycle anew: repeat 0 is the absent index,
 *    repeat 1 differs from it, and a trait's two repeats agree, since the
 *    style draw is the same in every repeat.
 * 7. A choice of 1, 2 or 3 nod cycles weighted 51, 33 and 16 draws them in
 *    that order of frequency over 600 seeds, the first within 8 points of
 *    51 %, and repeats for one seed.
 * 8. The report entry carries the key, the value and the range's source.
 * 9. A performer's draw does not depend on how many draws other performers
 *    or other keys took first: performer a's amplitude read alone equals the
 *    one read after performer b drew five quantities and a drew a choice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the interpolation, the bounded scatter, determinism, the style and the report.
 * @evidence contracts/development/testing.md#behavioral-verification Reads quantities through performers' contexts at several skills, seeds, actions and instances.
 * @evidence contracts/development/testing.md#independent-expectations The means are the range ends at levels 0 and 1; the bound is two truncated spreads of each draw, combined by the style share.
 */
export async function test_motions_authoring_variation_quantity(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = (
    p: number,
    seed: string = "unit",
    action: string = "unit",
    instance: number = 1,
    subject: string = "a",
  ): IAutoMovieMotionHumanActionContext => {
    const base = motionActionContext(body, {}, { seed, subject });
    const skill = humanSkillResolve({ type: "continuous", p }, seed);
    return {
      ...base,
      skill,
      random: (channel: string) =>
        humanSkillStream(skill, subject, action, instance, channel),
    };
  };
  const plain: IAutoMovieMotionHumanVariation.IRange = {
    key: AMPLITUDE.key,
    novice: AMPLITUDE.novice,
    elite: AMPLITUDE.elite,
    unit: AMPLITUDE.unit,
    source: AMPLITUDE.source,
  };
  const levels: number[] = [0, 1 / 3, 2 / 3, 1].map(
    (p: number): number =>
      AutoMovieMotionHumanVariation.quantity(context(p), { range: plain }).value,
  );
  TestValidator.predicate(
    "without scatter the value is the range at the skill, monotone",
    levels[0] === 0.3 &&
      levels[3] === 0.4 &&
      levels.every((v: number, i: number): boolean => i === 0 || v > levels[i - 1]!),
  );

  const spread = (p: number): number[] =>
    SEEDS.map(
      (seed: string): number =>
        AutoMovieMotionHumanVariation.quantity(context(p, seed), {
          range: AMPLITUDE,
        }).value,
    );
  const deviation = (values: number[]): number => {
    const mean: number = values.reduce((s: number, v: number) => s + v, 0) / values.length;
    return Math.sqrt(
      values.reduce((s: number, v: number) => s + (v - mean) ** 2, 0) /
        values.length,
    );
  };
  const novice: number[] = spread(0);
  const elite: number[] = spread(1);
  const bound = (values: number[], mean: number, cv: number): boolean =>
    values.every(
      (v: number): boolean => Math.abs(v / mean - 1) <= 2 * Math.SQRT2 * cv + 1e-12,
    );
  TestValidator.predicate(
    "the scatter is bounded and falls with skill",
    bound(novice, 0.3, 0.12) &&
      bound(elite, 0.4, 0.03) &&
      deviation(novice) / 0.3 > deviation(elite) / 0.4,
  );

  const once = AutoMovieMotionHumanVariation.quantity(context(0.5, "s"), {
    range: AMPLITUDE,
  }).value;
  TestValidator.predicate(
    "the same seed and instance repeat; another instance or seed differs",
    once === AutoMovieMotionHumanVariation.quantity(context(0.5, "s"), { range: AMPLITUDE }).value &&
      once !== AutoMovieMotionHumanVariation.quantity(context(0.5, "s", "unit", 2), { range: AMPLITUDE }).value &&
      once !== AutoMovieMotionHumanVariation.quantity(context(0.5, "t"), { range: AMPLITUDE }).value,
  );

  let within: number = 0;
  let between: number = 0;
  for (const seed of SEEDS) {
    const a = AutoMovieMotionHumanVariation.quantity(context(0, seed, "wave"), {
      range: AMPLITUDE,
    }).value;
    const b = AutoMovieMotionHumanVariation.quantity(
      context(0, seed, "point"),
      { range: AMPLITUDE },
    ).value;
    const c = AutoMovieMotionHumanVariation.quantity(
      context(0, seed, "point", 1, "b"),
      { range: AMPLITUDE },
    ).value;
    within += Math.abs(a - b);
    between += Math.abs(a - c);
  }
  TestValidator.predicate(
    "one performer's actions share its style",
    within < between,
  );

  // A trait (style 1) is the performer's alone: two actions agree exactly;
  // a pure trial scatter (style 0) differs between them.
  const trait: IAutoMovieMotionHumanVariation.IRange = {
    ...AMPLITUDE,
    style: 1,
  };
  const trial: IAutoMovieMotionHumanVariation.IRange = {
    ...AMPLITUDE,
    style: 0,
  };
  TestValidator.predicate(
    "a trait is the performer's, a trial scatter the instance's",
    AutoMovieMotionHumanVariation.quantity(context(0, "s", "wave"), { range: trait }).value ===
      AutoMovieMotionHumanVariation.quantity(context(0, "s", "point"), { range: trait }).value &&
      AutoMovieMotionHumanVariation.quantity(context(0, "s", "wave"), { range: trial }).value !==
        AutoMovieMotionHumanVariation.quantity(context(0, "s", "point"), { range: trial }).value,
  );

  // Each repeat of a stroke takes its own instance draw; the style holds.
  const cycle = (
    range: IAutoMovieMotionHumanVariation.IRange,
    repeat?: number,
  ): number =>
    AutoMovieMotionHumanVariation.quantity(context(0, "s"), {
      range,
      repeat,
    }).value;
  TestValidator.predicate(
    "a repeat draws its instance anew and keeps the style",
    cycle(AMPLITUDE) === cycle(AMPLITUDE, 0) &&
      cycle(AMPLITUDE, 1) !== cycle(AMPLITUDE, 0) &&
      cycle(trait, 1) === cycle(trait, 0),
  );

  // A choice draws its options in proportion to their weights. At n = 600 the
  // binomial deviation of a 51 % share is sqrt(0.51 * 0.49 / 600), about 2
  // points, so the 8-point band is about four deviations.
  const nods: IAutoMovieMotionHumanVariation.IChoice = {
    key: "nod.cycles",
    options: [
      { value: 1, weight: 51 },
      { value: 2, weight: 33 },
      { value: 3, weight: 16 },
    ],
    source: { type: "cited", citation: "a test choice" },
  };
  const tally: number[] = [0, 0, 0, 0];
  for (let i: number = 0; i < 600; ++i)
    ++tally[
      AutoMovieMotionHumanVariation.choice(context(0.5, `n${i}`), nods).value
    ]!;
  TestValidator.predicate(
    "a choice follows its weights, and repeats for one seed",
    tally[1]! > tally[2]! &&
      tally[2]! > tally[3]! &&
      Math.abs(tally[1]! / 600 - 0.51) < 0.08 &&
      AutoMovieMotionHumanVariation.choice(context(0.5, "q"), nods).value ===
        AutoMovieMotionHumanVariation.choice(context(0.5, "q"), nods).value,
  );

  const read = AutoMovieMotionHumanVariation.quantity(context(1), {
    range: AMPLITUDE,
  });
  TestValidator.equals("the report entry", read.use, {
    key: "strike.amplitude",
    value: read.value,
    source: { type: "cited", citation: "a test range" },
  });

  // Draws are keyed, not sequenced: other performers' and keys' draws taken
  // first leave a performer's value as it was.
  const alone: number = AutoMovieMotionHumanVariation.quantity(
    context(0.5, "order", "wave", 1, "a"),
    { range: AMPLITUDE },
  ).value;
  for (let i: number = 0; i < 5; ++i)
    AutoMovieMotionHumanVariation.quantity(
      context(0.5, "order", "wave", 1, "b"),
      { range: AMPLITUDE, repeat: i },
    );
  AutoMovieMotionHumanVariation.choice(
    context(0.5, "order", "wave", 1, "a"),
    nods,
  );
  TestValidator.equals(
    "a performer's draw is independent of the draws taken before it",
    AutoMovieMotionHumanVariation.quantity(
      context(0.5, "order", "wave", 1, "a"),
      { range: AMPLITUDE },
    ).value,
    alone,
  );
}
