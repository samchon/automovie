import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanHandShape } from "../../../../../packages/motions/src/internal/hand-kinematics/presets/HumanHandShape";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * `AutoMovieMotionHumanHand.shape` blends a named hand shape in over its
 * window, holds it, and blends it out, with an extra curl on the four
 * fingers.
 *
 * On an m-average performer over a reach's phases (approach 0.6 s, hold 0.5
 * s, release 0.4 s):
 *
 * 1. The part prepares tracks on the hand's digit joints over the window,
 *    with no modifier, event, claim or default.
 * 2. At the window's opening the posture is unchanged; on the plateau every
 *    joint of the shape is the shape's own angle; past the closing instant the
 *    posture is unchanged again.
 * 3. With `end` absent the shape is held through the action's last active sample.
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
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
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

  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    fist,
  ) as AutoMovieHumanoidBone[];
  const before: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of bones) before[bone] = entry.joints[bone] ?? [0, 0, 0];
  const windowed: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: "right",
      shape: "fist",
      start: "start",
      end: "end",
    });
  TestValidator.predicate(
    "the window owns exactly the right hand's digit tracks",
    windowed.tracks.length === bones.length &&
      (windowed.modifiers?.length ?? 0) === 0 &&
      windowed.events.length === 0 &&
      windowed.claims.length === 0 &&
      windowed.defaults.length === 0 &&
      bones.every((bone) => windowed.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "joint" && track.bone === bone &&
          nclose(track.start, phases.time("start")) &&
          nclose(track.end, phases.time("end")),
      )),
  );
  const write = read(windowed);
  const peak: number = phases.time("contact");
  TestValidator.predicate(
    "the window's opening leaves the entry digit angles",
    same(write(phases.time("start")).joints, before),
  );
  TestValidator.predicate(
    "the window's close leaves the entry digit angles",
    same(write(phases.end).joints, before),
  );
  const plateau: IAutoMovieMotionHumanPosture = write(peak);
  TestValidator.predicate(
    "the plateau holds the shape",
    same(plateau.joints, fist),
  );
  TestValidator.predicate(
    "the same second reads the same posture",
    same(write(peak).joints, plateau.joints),
  );

  const held: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: "right",
      shape: "fist",
      start: "start",
    });
  TestValidator.predicate(
    "with no closing instant the shape is held to the end",
    held.tracks.every((track) => nclose(track.end, phases.end)) &&
      same(read(held)(phases.end - 1e-6).joints, fist),
  );

  const curled: IAutoMovieMotionHumanPosture = read(AutoMovieMotionHumanHand.shape(
    context,
    { phases, side: "right", shape: "relaxed", curl: 20, start: "start", end: "end" },
  ))(peak);
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    "right",
    "relaxed",
  );
  TestValidator.predicate(
    "a curl flexes every joint of the four fingers and leaves the thumb",
    (Object.keys(relaxed) as AutoMovieHumanoidBone[]).every(
      (bone: AutoMovieHumanoidBone): boolean => {
        const [flexion, abduction, twist] = relaxed[bone]!;
        const want: IAutoMovieJointPose = body.projection.values(
          bone,
          flexion + (bone.includes("Thumb") ? 0 : 20),
          abduction,
          twist,
        );
        return nclose(curled.joints[bone]![0], want.flexion ?? 0, EPSILON);
      },
    ),
  );
  TestValidator.predicate(
    "the shape's own table is left as it was",
    JSON.stringify(HumanHandShape("right", "fist")) === table,
  );

  const left: IAutoMovieMotionHumanPosture = read(AutoMovieMotionHumanHand.shape(
    context,
    { phases, side: "left", shape: "fist", start: "start", end: "end" },
  ))(peak);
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

  function read(
    part: IAutoMovieMotionHumanPreparedPart,
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number): IAutoMovieMotionHumanPosture =>
      sample(time, [], undefined, entry);
  }
}

function same(
  actual: IAutoMovieMotionHumanPosture["joints"],
  expected: IAutoMovieMotionHumanPosture["joints"],
): boolean {
  return (Object.keys(expected) as AutoMovieHumanoidBone[]).every(
    (bone: AutoMovieHumanoidBone): boolean =>
      [0, 1, 2].every((axis: number): boolean =>
        nclose(actual[bone]?.[axis] ?? 0, expected[bone]![axis]!, EPSILON),
      ),
  );
}

/* Rounding of a blend at weight 1, degrees. */
const EPSILON: number = 1e-6;
