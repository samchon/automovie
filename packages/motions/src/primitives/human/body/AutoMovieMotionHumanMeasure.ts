import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureHumanArm } from "../../../internal/motion-compiler/body-measure/measureHumanArm";
import { measureHumanLeg } from "../../../internal/motion-compiler/body-measure/measureHumanLeg";
import { prepareMeasureHumanFloor } from "../../../internal/motion-compiler/body-measure/prepareMeasureHumanFloor";
import { prepareMeasureHumanJoint } from "../../../internal/motion-compiler/body-measure/prepareMeasureHumanJoint";

/**
 * Read what a performer's own segments measure: how long its arm and leg are,
 * where a joint lies on its upright trunk and how high the floor under it is.
 *
 * Use it to size a template from the body, such as a stride by the leg or a
 * distance by the arm. These are the rig's lengths, not what a joint range
 * lets the body reach: to see whether a target is within reach, use
 * `AutoMovieMotionHumanReach.measure`. Skill and seed change nothing here.
 */
export namespace AutoMovieMotionHumanMeasure {
  /**
   * Measure the straight arm from the shoulder joint.
   *
   * Follows the segment chain of Winter, _Biomechanics and Motor Control of
   * Human Movement_ (4th ed., ch. 4), as Unity `HumanDescription` sums it for an
   * avatar's arm.
   *
   * @param body The performer's body.
   * @param to Where the arm ends: at the wrist joint, at the middle of the
   *   palm, or at the tip of the hand; the wrist when absent.
   * @returns Metres.
   */
  export function arm(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    to: "wrist" | "palm" | "tip" | undefined = undefined,
  ): number {
    return measureHumanArm(body, to);
  }

  /**
   * Measure the straight leg from the hip joint.
   *
   * Follows the same segment chain as `arm`.
   *
   * @param body The performer's body.
   * @param to Where the leg ends: at the ankle joint, or at the sole under it;
   *   the ankle when absent.
   * @returns Metres.
   */
  export function leg(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    to: "ankle" | "sole" | undefined = undefined,
  ): number {
    return measureHumanLeg(body, to);
  }

  /**
   * Place a joint's rest position on a posture's root: where the hips, or a
   * shoulder of the unbent trunk, stand under the posture's heading, pitch and
   * roll.
   *
   * It reads the root alone and no joint angle. For a joint of a bent trunk,
   * resolve the posture (`AutoMovieMotionHumanPose.resolve`) and read its
   * bones. The place is the rest position in the root's frame, as three.js
   * `Object3D.localToWorld` composes it.
   *
   * @param body The performer's body.
   * @param bone The joint's bone; the hips when absent.
   * @returns The reader of the joint, world metres, at a posture's root and
   *   attitude.
   */
  export function prepareJoint(
    body: Pick<IAutoMovieMotionHumanBody, "rest">,
    bone: AutoMovieHumanoidBone | undefined = undefined,
  ): (
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
  ) => IAutoMovieVector3 {
    return prepareMeasureHumanJoint(body, bone);
  }

  /**
   * Measure the height of the floor the entered feet stand on: under the lower
   * ankle.
   *
   * @param body The performer's body.
   * @returns The reader of the height, world metres, at the entry's feet
   *   (`entry.feet`).
   */
  export function prepareFloor(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
  ): (feet: IAutoMovieMotionHumanEntryState["feet"]) => number {
    return prepareMeasureHumanFloor(body);
  }
}
