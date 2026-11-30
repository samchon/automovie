import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPose";
import { readHumanBone } from "../../../../../packages/motions/src/body/internal/readHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Key postures whose path would pass a joint's range between the keys are
 * refused, never clamped, while keys whose path stays inside pass.
 *
 * On a trained m-average performer standing facing +Z, the lumbar joint's
 * flexion keyed at a reach's `start`, `contact` and `end`, its range read
 * from the rig (`AutoMovieEngineKinematics.getConstraint`):
 *
 * 1. Keys rising to half a degree short of the range's end and holding there
 *    (0, end - 0.5, end - 0.5) pass the middle key still rising, so the path
 *    overshoots the end between the last two keys: refused as `parameter` on
 *    `keys[2].posture` or `keys[1].posture`, with the range as `feasible`.
 * 2. The same rise in two keys (0, end - 0.5) is one minimum-jerk segment,
 *    which never passes its keys: it passes.
 * 3. Keys rising evenly (0, half, end - 0.5) keep the path between the keys:
 *    they pass.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the overshoot refusal and the two paths that stay in range.
 * @evidence contracts/development/testing.md#behavioral-verification Builds key parts through the owner and reads their refusals.
 * @evidence contracts/development/testing.md#independent-expectations A via-point spline passing an interior key at speed overshoots a held end by construction; a single minimum-jerk segment is monotone between its keys.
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
            at: at[i]!,
            posture: flexed(degrees),
          }),
        ),
      }),
    );
  }

  const held: AutoMovieMotionHumanRefusal | null = keys(
    [0, end - 0.5, end - 0.5],
    ["start", "contact", "end"],
  );
  TestValidator.predicate(
    "a path that passes the range's end between keys is refused with the range",
    held !== null &&
      held.kind === "parameter" &&
      /^keys\[[12]\]\.posture$/.test(held.axis) &&
      held.feasible?.kind === "range" &&
      held.feasible.maximum === end,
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
