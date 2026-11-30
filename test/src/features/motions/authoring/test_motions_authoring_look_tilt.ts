import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { AutoMovieMotionHumanLook, AutoMovieMotionHumanPhases } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A head tilt rolls the head toward one shoulder by a lateral flexion shared
 * half by the neck and half by the head, added to what the posture holds.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * from `start` to `end`:
 *
 * 1. A roll of 10 degrees toward the left shoulder adds -5 degrees of
 *    abduction to the neck and -5 to the head (a left side bend is a negative
 *    abduction), and leaves their flexion and twist.
 * 2. A roll toward the right mirrors it: +5 and +5.
 * 3. The part is one `layer`-stage modifier on the head named `look.tilt`
 *    with its window's instants, whose influence is the phases' influence
 *    over that window.
 * 4. A ranged roll uses its bounds at the novice and elite skill endpoints.
 *    Seeded scatter replays the same roll and changes with the seed, with the
 *    drawn degrees reported and split equally at the joints.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the split, the sign, the mirror and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds tilt parts through the owner and reads their modifiers' output.
 * @evidence contracts/development/testing.md#independent-expectations The cervical split is half the roll each by hand, with the side bend's sign from the joint axes.
 */
export async function test_motions_authoring_look_tilt(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  function tilted(
    roll: IAutoMovieMotionHumanLook.ITilt["roll"],
    performer: IAutoMovieMotionHumanActionContext = context,
  ): {
    part: IAutoMovieMotionHumanAuthoring.IPart;
    posture: IAutoMovieMotionHumanPosture;
  } {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanLook.tilt(performer, {
        phases,
        from: "start",
        to: "end",
        roll,
      });
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    return {
      part,
      posture: modifier.write({
        posture: entry,
        seconds: phases.at("contact"),
        before,
      }),
    };
  }
  function delta(
    posture: IAutoMovieMotionHumanPosture,
    bone: "neck" | "head",
    axis: 0 | 1 | 2,
  ): number {
    return (posture.joints[bone]?.[axis] ?? 0) - (entry.joints[bone]?.[axis] ?? 0);
  }

  const left = tilted(10);
  TestValidator.predicate(
    "a roll to the left adds -5 degrees of abduction to the neck and the head",
    nclose(delta(left.posture, "neck", 1), -5) &&
      nclose(delta(left.posture, "head", 1), -5) &&
      nclose(delta(left.posture, "neck", 0), 0) &&
      nclose(delta(left.posture, "neck", 2), 0),
  );
  const right = tilted(-10);
  TestValidator.predicate(
    "a roll to the right mirrors it",
    nclose(delta(right.posture, "neck", 1), 5) &&
      nclose(delta(right.posture, "head", 1), 5),
  );
  const modifier: IAutoMovieMotionHumanModifier = left.part.modifiers[0]!;
  const expected = phases.influence({ from: "start", to: "end" });
  TestValidator.predicate(
    "the part is one layer-stage head modifier over the window's influence",
    left.part.primitives.length === 0 &&
      left.part.modifiers.length === 1 &&
      modifier.name === "look.tilt start-end" &&
      modifier.stage === "layer" &&
      JSON.stringify(modifier.channels) === JSON.stringify(["head"]) &&
      JSON.stringify(modifier.influence) === JSON.stringify(expected),
  );

  const range: IAutoMovieMotionHumanVariation.IRange = {
    key: "look.test.roll",
    novice: 16,
    elite: 8,
    unit: "degrees",
    source: { type: "provisional", missing: "an authored test range" },
  };
  const novice = tilted(range, {
    ...context,
    skill: { ...context.skill, axes: { ...context.skill.axes, path: 0 } },
  });
  const elite = tilted(range, {
    ...context,
    skill: { ...context.skill, axes: { ...context.skill.axes, path: 1 } },
  });
  TestValidator.predicate(
    "a roll range uses the skill endpoints and keeps an explicit roll fixed",
    nclose(delta(novice.posture, "neck", 1), -8) &&
      nclose(delta(elite.posture, "neck", 1), -4) &&
      left.part.variations === undefined,
  );
  function scatter(seed: string): ReturnType<typeof tilted> {
    return tilted(
      { ...range, scatter: [0.05, 0.05] },
      motionActionContext(body, {}, { seed }),
    );
  }
  const a = scatter("a");
  const b = scatter("b");
  const use: IAutoMovieMotionHumanVariation.IUse = a.part.variations![0]!;
  TestValidator.predicate(
    "a seeded roll replays and its reported value is the sum of both joints' rolls",
    use.key === range.key &&
      !nclose(use.value, b.part.variations![0]!.value) &&
      nclose(use.value, scatter("a").part.variations![0]!.value) &&
      nclose(delta(a.posture, "neck", 1), -use.value / 2) &&
      nclose(delta(a.posture, "head", 1), -use.value / 2),
  );
}
