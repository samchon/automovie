import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPose";
import { readHumanBone } from "../../../../../packages/motions/src/internal/body-kinematics/readHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * A joint's path through key postures stays between the keys, so keys inside
 * the joint's range keep the path inside it, and a key past the range is
 * refused, never clamped.
 *
 * On a trained m-average performer standing facing +Z, the lumbar joint's
 * flexion keyed at a reach's `start`, `contact` and `end`, its range read
 * from the rig (`AutoMovieEngineKinematics.getConstraint`):
 *
 * 1. Keys rising fast to half a degree short of the range's end over 0.6 s and
 *    then only a tenth of a degree more over 0.9 s (0, end - 0.5, end - 0.4)
 *    pass, and at every millisecond the flexion the part writes lies between
 *    its keys.
 * 2. The same rise held over the last two keys (0, end - 0.5, end - 0.5)
 *    comes to rest at the held key, so it never passes it: it passes.
 * 3. The same rise in two keys (0, end - 0.5) is one minimum-jerk segment,
 *    which never passes its keys: it passes.
 * 4. Keys rising evenly (0, half, end - 0.5) keep the path between the keys:
 *    they pass.
 * 5. A key five degrees past the range's end is refused as `parameter` on that
 *    key's posture, with the range as `feasible`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the path that stays between its keys, the paths that pass and the key past the range.
 * @evidence contracts/development/testing.md#behavioral-verification Builds key parts through the owner, reads the flexion their primitive writes and their refusals.
 * @evidence contracts/development/testing.md#independent-expectations A segment whose end tangents lie in Fritsch and Carlson's region (1980) is monotone between its keys; a coordinate held over two keys rests there; a single minimum-jerk segment is monotone between its keys.
 */
export async function test_motions_authoring_pose_range(): Promise<void> {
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
  const end: number = AutoMovieEngineKinematics.getConstraint(
    "spine",
    readHumanBone(body, "spine")?.constraint ?? null,
  )!.flexion!.max;
  const flexed = (degrees: number): IAutoMovieMotionHumanPosture => ({
    ...entry,
    joints: { ...entry.joints, spine: [degrees, 0, 0] },
  });
  function keys(
    angles: readonly number[],
    at: readonly IAutoMovieMotionHumanPhases.Instant[],
  ): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        keys: angles.map(
          (
            degrees: number,
            i: number,
          ): IAutoMovieMotionHumanPose.IKey => ({
            time: at[i]!,
            posture: flexed(degrees),
          }),
        ),
      }),
    );
  }

  const surge: readonly number[] = [0, end - 0.5, end - 0.4];
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanPose.keys(context, {
      phases,
      keys: (["start", "contact", "end"] as const).map(
        (at, i: number): IAutoMovieMotionHumanPose.IKey => ({
          time: at,
          posture: flexed(surge[i]!),
        }),
      ),
    });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  let most: number = -Infinity;
  let least: number = Infinity;
  for (let k: number = 0; k <= 1500; ++k) {
    const flexion = read(k / 1000, [], ["trunk"], entry).joints.spine![0];
    most = Math.max(most, flexion);
    least = Math.min(least, flexion);
  }
  TestValidator.predicate(
    `a fast rise onto a slow one stays between its keys (${least} to ${most} of ${end - 0.4})`,
    least >= -1e-9 && most <= end - 0.4 + 1e-9 && most >= end - 0.4 - 1e-6,
  );
  const past: AutoMovieMotionHumanRefusal | null = keys(
    [0, end + 5],
    ["start", "contact"],
  );
  TestValidator.predicate(
    "a key past the range is refused with the range",
    past !== null &&
      past.kind === "parameter" &&
      past.axis === "keys[1].posture" &&
      past.feasible?.kind === "range" &&
      past.feasible.maximum === end,
  );
  TestValidator.equals(
    "a rise held over its last two keys rests at the held key and passes",
    keys([0, end - 0.5, end - 0.5], ["start", "contact", "end"]),
    null,
  );
  TestValidator.equals(
    "the same rise in two keys passes",
    keys([0, end - 0.5], ["start", "contact"]),
    null,
  );
  TestValidator.equals(
    "an even rise through three keys passes",
    keys([0, (end - 0.5) / 2, end - 0.5], ["start", "contact", "end"]),
    null,
  );
}
