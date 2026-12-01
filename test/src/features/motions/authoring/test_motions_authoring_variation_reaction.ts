import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The seeds the distribution is read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 300 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/**
 * Each sense's generic mean, seconds, from the bands' cited numbers rounded to
 * the millisecond: 213 ms seen, times 284 / 331 heard and 271.3 / 292.8 felt.
 */
const MEANS = {
  seen: 0.213,
  heard: Math.round(213 * (284 / 331)) / 1000,
  touch: Math.round(213 * (271.3 / 292.8)) / 1000,
};

/**
 * A reaction time is its sense's generic band unless a discipline states its
 * own: the same at every skill, positive, skewed toward long times, bounded
 * by its truncated log-normal draw, the same for the same seed, and reported
 * with its basis.
 *
 * Scenarios:
 *
 * 1. The seen band gives one seed the same time at the novice and at the
 *    elite, since simple reaction time does not differ with skill; an absent
 *    cue is `seen`.
 * 2. Over 300 seeds, for each sense, every time lies within
 *    m · exp(±z σ − σ² / 2), m the sense's mean (0.213 s seen, times
 *    284 / 331 heard and 271.3 / 292.8 felt), σ = √ln(1 + 0.207²) and
 *    z = 2 (√0.31 + √0.69) the two truncated draws combined by the style
 *    share; the least lies above the 0.1 s below which a response is
 *    anticipation; the mean is within 5 % of m and the median below the mean.
 * 3. Over those seeds the mean heard time is shorter than the mean felt time,
 *    which is shorter than the mean seen time; each sense draws on its own.
 * 4. The same seed and instance repeat; another instance differs. Within one
 *    occurrence, repeat 0 is the absent index and repeat 1 differs from it,
 *    and two named stimuli at repeat 0 differ from each other and from the
 *    unnamed one, while a band whose scatter is all style gives each pair one
 *    time.
 * 5. A discipline's seen band without scatter replaces the generic one:
 *    0.375 s at the novice and 0.31 s at the elite, exactly; its heard band
 *    stays generic.
 * 6. The report entry carries the sense's key, the time and the citation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the skill independence, the senses' order, the bounded skewed draw, determinism, the discipline override and the report.
 * @evidence contracts/development/testing.md#behavioral-verification Reads reaction times through performers' contexts at both ends of skill, for each sense, over seeds and instances, with and without a discipline.
 * @evidence contracts/development/testing.md#independent-expectations The means are recomputed here from the cited studies' numbers, and the bound from the cited coefficient of variation, style share and the truncation of two draws; the discipline's times are its range ends.
 */
export async function test_motions_authoring_variation_reaction(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = (
    level: "novice" | "elite",
    seed: string = "unit",
    instance: number = 1,
  ): IAutoMovieMotionHumanActionContext => {
    const base = motionActionContext(body, {}, { seed, subject: "a" });
    const skill = HumanSkill.resolve({ type: "level", level }, seed);
    return {
      ...base,
      skill,
      random: (channel: string) =>
        HumanSkill.stream(skill, "a", "wait", instance, channel),
    };
  };
  const seconds = (
    sense: keyof IAutoMovieMotionHumanVariation.IReactions,
    level: "novice" | "elite" = "novice",
    seed?: string,
    instance?: number,
  ): number =>
    AutoMovieMotionHumanVariation.reaction(context(level, seed, instance), { sense })
      .seconds;

  TestValidator.predicate(
    "simple reaction time does not differ with skill, and sight is the default",
    seconds("seen", "novice", "s") === seconds("seen", "elite", "s") &&
      seconds("seen", "novice", "s") ===
        AutoMovieMotionHumanVariation.reaction(context("novice", "s"), {}).seconds,
  );

  const sigma: number = Math.sqrt(Math.log(1 + 0.207 ** 2));
  const z: number = 2 * (Math.sqrt(0.31) + Math.sqrt(0.69));
  const averages: Record<"seen" | "heard" | "touch", number> = {
    seen: 0,
    heard: 0,
    touch: 0,
  };
  for (const cue of ["seen", "heard", "touch"] as const) {
    const times: number[] = SEEDS.map((seed: string): number =>
      seconds(cue, "novice", seed),
    );
    const low: number = MEANS[cue] * Math.exp(-z * sigma - sigma ** 2 / 2);
    const high: number = MEANS[cue] * Math.exp(z * sigma - sigma ** 2 / 2);
    const mean: number =
      times.reduce((sum: number, t: number): number => sum + t, 0) / times.length;
    const median: number = [...times].sort((a: number, b: number) => a - b)[
      times.length / 2
    ]!;
    averages[cue] = mean;
    TestValidator.predicate(
      `every ${cue} time is bounded, above 0.1 s, centred on its mean and skewed long`,
      times.every((t: number): boolean => t >= low - 1e-9 && t <= high + 1e-9) &&
        low > 0.1 &&
        Math.abs(mean / MEANS[cue] - 1) < 0.05 &&
        median < mean,
    );
  }
  TestValidator.predicate(
    "on average hearing answers first, then touch, then sight",
    averages.heard < averages.touch && averages.touch < averages.seen,
  );

  TestValidator.predicate(
    "the same seed and instance repeat; another instance differs",
    seconds("seen", "novice", "r") === seconds("seen", "novice", "r") &&
      seconds("seen", "novice", "r") !== seconds("seen", "novice", "r", 2),
  );

  // Two reactions in one occurrence: each its own instance draw, one style.
  const again = (
    repeat: number | undefined,
    range: IAutoMovieMotionHumanVariation.IRange = AutoMovieMotionHumanVariation
      .MECHANISMS.reaction.seen,
  ): number =>
    AutoMovieMotionHumanVariation.reaction(context("novice", "w"), {
      repeat,
      discipline: { name: "probe", ranges: [], mechanisms: { reaction: { seen: range } } },
    }).seconds;
  const trait: IAutoMovieMotionHumanVariation.IRange = {
    ...AutoMovieMotionHumanVariation.MECHANISMS.reaction.seen,
    style: 1,
  };
  TestValidator.predicate(
    "two reactions in one occurrence differ, and a trait's agree",
    again(undefined) === again(0) &&
      again(1) !== again(0) &&
      again(1, trait) === again(0, trait),
  );

  // Two stimuli in one occurrence, both at repeat 0: apart, one style.
  const answer = (
    stimulus: string | undefined,
    range: IAutoMovieMotionHumanVariation.IRange = AutoMovieMotionHumanVariation
      .MECHANISMS.reaction.seen,
  ): number =>
    AutoMovieMotionHumanVariation.reaction(context("novice", "w"), {
      stimulus,
      discipline: { name: "probe", ranges: [], mechanisms: { reaction: { seen: range } } },
    }).seconds;
  TestValidator.predicate(
    "two stimuli in one occurrence differ, and a trait's agree",
    answer("partner.stroke") !== answer("give.release") &&
      answer("partner.stroke") !== answer(undefined) &&
      answer("partner.stroke", trait) === answer("give.release", trait),
  );

  const combat: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "combat",
    ranges: [],
    mechanisms: {
      reaction: {
        seen: {
          key: "combat.reaction",
          novice: 0.375,
          elite: 0.31,
          unit: "s",
          source: { type: "cited", citation: "a test discipline" },
          axis: "reaction",
        },
      },
    },
  };
  TestValidator.predicate(
    "a discipline's band replaces the generic one, and only that band",
    nclose(
      AutoMovieMotionHumanVariation.reaction(context("novice"), {
        discipline: combat,
      }).seconds,
      0.375,
    ) &&
      nclose(
        AutoMovieMotionHumanVariation.reaction(
          { ...context("elite"), discipline: combat },
          {},
        ).seconds,
        0.31,
      ) &&
      AutoMovieMotionHumanVariation.reaction(context("novice"), {
        sense: "heard",
        discipline: combat,
      }).seconds === seconds("heard"),
  );

  const read = AutoMovieMotionHumanVariation.reaction(context("elite"), { sense: "touch" });
  TestValidator.equals("the report entry", read.uses, [
    {
      key: "variation.reaction.touch",
      value: read.seconds,
      source: AutoMovieMotionHumanVariation.MECHANISMS.reaction.touch.source,
    },
  ]);
}
