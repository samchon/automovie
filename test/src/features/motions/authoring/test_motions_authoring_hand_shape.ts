import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { HumanHandShape } from "../../../../../packages/motions/src/posture/internal/HumanHandShape";

/**
 * `AutoMovieMotionHumanHand.shape` blends a named hand shape in over its
 * window, holds it, and blends it out, with an extra curl on the four
 * fingers.
 *
 * On an m-average performer over a reach's phases (approach 0.6 s, hold 0.5
 * s, release 0.4 s):
 *
 * 1. The part is one primitive on the hand's channel over the window, with no
 *    modifier, event, claim or default.
 * 2. At the window's opening the posture is unchanged; on the plateau every
 *    joint of the shape is the shape's own angle; past the closing instant the
 *    posture is unchanged again.
 * 3. With `to` absent the shape is held to the action's end.
 * 4. A 20-degree curl adds 20 degrees of flexion to every joint of the four
 *    fingers and leaves the thumb, and leaves the shape's own table as it was.
 * 5. The left hand's shape is the right one's, joint for joint.
 * 6. The same second reads the same posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the part's shape, the window's three regions, the hold, the curl, the mirror and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Builds shape parts through the owner and reads their primitive's postures.
 * @evidence contracts/development/testing.md#independent-expectations The minimum-jerk influence is 0 outside its window and 1 on its plateau, so the posture there is the posture before and the shape's table, plus the stated curl, respectively.
 */
export async function test_motions_authoring_hand_shape(): Promise<void> {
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
  const fist: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    "right",
    "fist",
  );
  const table: string = JSON.stringify(fist);

  const windowed: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: "right",
      shape: "fist",
      from: "start",
      to: "end",
    });
  TestValidator.predicate(
    "one primitive on the right hand's channel over the window",
    windowed.primitives.length === 1 &&
      windowed.modifiers.length === 0 &&
      windowed.events.length === 0 &&
      windowed.claims.length === 0 &&
      windowed.defaults.length === 0 &&
      JSON.stringify(windowed.primitives[0]!.channels) ===
        JSON.stringify(["rightHand"]) &&
      windowed.primitives[0]!.from === phases.at("start") &&
      windowed.primitives[0]!.to === phases.at("end"),
  );
  const write: IAutoMovieMotionHumanPrimitive["write"] =
    windowed.primitives[0]!.write;
  TestValidator.predicate(
    "the window's opening leaves the posture",
    write(entry, phases.at("start")) === entry,
  );
  TestValidator.predicate(
    "the window's close leaves the posture",
    write(entry, phases.at("end")) === entry,
  );
  const plateau: IAutoMovieMotionHumanPosture = write(entry, phases.at("contact"));
  TestValidator.predicate(
    "the plateau holds the shape",
    same(plateau.joints, fist, 0),
  );
  TestValidator.predicate(
    "the same second reads the same posture",
    JSON.stringify(write(entry, phases.at("contact"))) ===
      JSON.stringify(plateau),
  );

  const held: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: "right",
      shape: "fist",
      from: "start",
    });
  TestValidator.predicate(
    "with no closing instant the shape is held to the end",
    held.primitives[0]!.to === phases.duration &&
      same(held.primitives[0]!.write(entry, phases.duration).joints, fist, 0),
  );

  const curled: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanHand.shape(
    context,
    { phases, side: "right", shape: "relaxed", curl: 20, from: "start", to: "end" },
  ).primitives[0]!.write(entry, phases.at("contact"));
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    "right",
    "relaxed",
  );
  TestValidator.predicate(
    "a curl flexes every joint of the four fingers and leaves the thumb",
    (Object.keys(relaxed) as AutoMovieHumanoidBone[]).every(
      (bone: AutoMovieHumanoidBone): boolean => {
        const want: number =
          relaxed[bone]![0] + (bone.includes("Thumb") ? 0 : 20);
        return nclose(curled.joints[bone]![0], want, EPSILON);
      },
    ),
  );
  TestValidator.predicate(
    "the shape's own table is left as it was",
    JSON.stringify(HumanHandShape("right", "fist")) === table,
  );

  const left: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanHand.shape(
    context,
    { phases, side: "left", shape: "fist", from: "start", to: "end" },
  ).primitives[0]!.write(entry, phases.at("contact"));
  TestValidator.predicate(
    "the left hand's shape is the right one's",
    (Object.keys(fist) as AutoMovieHumanoidBone[]).every(
      (bone: AutoMovieHumanoidBone): boolean => {
        const mirror: AutoMovieHumanoidBone = bone.replace(
          /^right/,
          "left",
        ) as AutoMovieHumanoidBone;
        return [0, 1, 2].every((axis: number): boolean =>
          nclose(left.joints[mirror]![axis]!, fist[bone]![axis]!, EPSILON),
        );
      },
    ),
  );
}

function same(
  actual: IAutoMovieMotionHumanPosture["joints"],
  expected: IAutoMovieMotionHumanPosture["joints"],
  epsilon: number,
): boolean {
  return (Object.keys(expected) as AutoMovieHumanoidBone[]).every(
    (bone: AutoMovieHumanoidBone): boolean =>
      [0, 1, 2].every((axis: number): boolean =>
        nclose(actual[bone]![axis]!, expected[bone]![axis]!, epsilon + EPSILON),
      ),
  );
}

/* Rounding of a blend at weight 1, degrees. */
const EPSILON: number = 1e-6;
