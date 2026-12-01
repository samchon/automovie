import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStyle,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActionRow,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanStyle,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A registered row uses its family's skill and fills only unset style factors.
 *
 * Scenarios:
 *
 * 1. A profile fills an unset flow while the row fixes weight and duration. An
 *    empty style does not claim a preference.
 * 2. The same profile seed preserves its trait across shots, even if the subject
 *    binding changes. A different profile seed changes the trait.
 * 3. The trial varies with the take seed and replays with the same seed. Family
 *    skill changes the read value without changing the trial's draw.
 */
export async function test_motions_perform_style_seed(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const range: IAutoMovieMotionHumanVariation.IRange = {
    key: "gesture.probe",
    unit: "m",
    novice: 1,
    elite: 2,
    scatter: [0.1, 0.1],
    source: { type: "cited", citation: "A synthetic range for this test" },
  };
  const law: IAutoMovieMotionHumanActionLaw<IParams> = {
    name: "styleProbe",
    family: "gesture",
    interrupts: {},
    plan(
      context: IAutoMovieMotionHumanActionContext<IParams>,
    ): IAutoMovieMotionHumanActionPlan {
      const trait: IAutoMovieMotionHumanVariation.IUse =
        AutoMovieMotionHumanVariation.quantity(context, {
          range: { ...range, key: "gesture.trait", style: 1 },
        }).use;
      const trial: IAutoMovieMotionHumanVariation.IUse =
        AutoMovieMotionHumanVariation.quantity(context, {
          range: { ...range, key: "gesture.trial", style: 0 },
        }).use;
      return {
        duration: 1,
        events: [{ name: "beat", share: 0.5 }],
        contacts: [],
        posture: () => context.entry.posture,
        variations: [trait, trial],
      };
    },
  };
  const row = AutoMovieMotionHumanActionRow.of("fixedStyleProbe", law, {
    effort: { weight: 0, time: 0.5, flow: undefined },
  });
  const style = { seed: "mara", effort: { weight: 1, flow: -1 } };
  const skills: IAutoMovieMotionHumanPerformer["skills"] = {
    gesture: { type: "level", level: "elite" },
  };
  function play(
    seed: string,
    subject: string,
    profile: IAutoMovieMotionHumanStyle,
    localSkill?: IAutoMovieMotionHumanPerformer["skills"],
  ): IAutoMovieMotionHumanSegment {
    const performance = new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject,
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "novice" },
          skills: localSkill,
          style: profile,
        },
      ],
      laws: [row],
      composition: {
        type: "intent",
        intent: { subject, capability: row.name },
      },
    });
    return performance.segments(subject)[0]!;
  }

  const first: IAutoMovieMotionHumanSegment = play(
    "take-a",
    "a",
    style,
    skills,
  );
  const effort: IAutoMovieMotionHumanEffort.IEffort | undefined = (
    first.params as IParams
  ).effort;
  TestValidator.predicate(
    "a fixed row retains explicit Effort factors and inherits missing ones",
    effort?.weight === 0 && effort.time === 0.5 && effort.flow === -1,
  );
  TestValidator.equals(
    "an empty effort carries no preference",
    AutoMovieMotionHumanStyle.reaches("gesture", {}, { effort: {} }),
    [],
  );
  const second: IAutoMovieMotionHumanSegment = play(
    "take-b",
    "alias",
    style,
    skills,
  );
  const otherStyle = { ...style, seed: "hana" };
  const other: IAutoMovieMotionHumanSegment = play(
    "take-a",
    "a",
    otherStyle,
    skills,
  );
  const replay: IAutoMovieMotionHumanSegment = play(
    "take-a",
    "a",
    style,
    skills,
  );
  const newTake: IAutoMovieMotionHumanSegment = play(
    "take-b",
    "a",
    style,
    skills,
  );
  const baseSkill: IAutoMovieMotionHumanSegment = play("take-a", "a", style);
  const trait = (segment: IAutoMovieMotionHumanSegment): number =>
    segment.plan.variations![0]!.value;
  const trial = (segment: IAutoMovieMotionHumanSegment): number =>
    segment.plan.variations![1]!.value;
  TestValidator.predicate(
    "a character trait follows its profile across shots",
    nclose(trait(first), trait(second), 1e-12) &&
      !nclose(trait(first), trait(other), 1e-12),
  );
  TestValidator.predicate(
    "only the take seed changes trial scatter and the row uses its family skill",
    nclose(trial(first), trial(replay), 1e-12) &&
      nclose(trial(first), trial(other), 1e-12) &&
      !nclose(trial(first), trial(newTake), 1e-12) &&
      nclose(trial(first) / 2, trial(baseSkill), 1e-12),
  );
  TestValidator.predicate(
    "the scheduled event stays on the authored clock",
    [first, second, other, replay, newTake, baseSkill].every(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        nclose(segment.plan.duration, 1, 1e-12) &&
        nclose(segment.plan.events[0]!.share, 0.5, 1e-12),
    ),
  );
}

interface IParams {
  effort?: IAutoMovieMotionHumanEffort.IEffort;
}
