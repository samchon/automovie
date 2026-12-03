import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanBalanceCentre } from "../../compose/internal/prepareHumanBalanceCentre";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { StrikingLegGoals } from "../../striking/internal/StrikingLegGoals";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import { staggerBounds } from "./staggerBounds";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareHumanTrunkPosePivot } from "../../compose/internal/prepareHumanTrunkPosePivot";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The body readings a stagger's legs and trunk share (`StaggerFeet`,
 * `staggerAdmission`, `stagger`): the trunk's shift of the centre of mass, the
 * knee's hint and the share of a swing a foot rises in.
 */
export namespace staggerKnots {
  /*
   * The centre of mass's shift per sine of the trunk's tilt about the hips, on
   * the entry's feet: the posture tilted `REFERENCE` degrees in pitch and in
   * roll (`humanTrunkPosePivot`) and its centre of mass read
   * (`humanBalanceCentre`).
   * Parameter body: The body.
   * Parameter entry: The posture the push meets.
   * Parameter centreOf: The body's prepared mass-centre reader.
   * Returns: The horizontal shift per sine of the pitch and of the roll,
   * metres.
   */
  export function bending(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMovieMotionHumanActionContext["entry"],
    centreOf: ReturnType<typeof prepareHumanBalanceCentre>,
  ): Record<BendingEntryResult, IAutoMovieVector3> {
    const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
      prepareHumanTrunkPosePivot(body);
    const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
      prepareLowerHumanPosture(body)(HUMAN_POSTURE_KNEE);
    const standing: IAutoMovieMotionHumanPosture = {
      ...entry.posture,
      limbs: {
        ...entry.posture.limbs,
        ...StrikingLegGoals.prepare(body, StrikingTarget.feet(entry))(),
      },
    };
    const upright: IAutoMovieVector3 = centreOf(standing);
    const sine: number = Math.sin((staggerBounds.REFERENCE * Math.PI) / 180);
    function shift(more: IBendingShiftMore): IAutoMovieVector3 {
      const tilted: IAutoMovieMotionHumanPosture = pivot(standing, more);
      const centre: IAutoMovieVector3 = centreOf({
        ...tilted,
        root: lower(tilted).root,
      });
      return {
        x: (centre.x - upright.x) / sine,
        y: 0,
        z: (centre.z - upright.z) / sine,
      };
    }
    return {
      pitch: shift({ pitch: staggerBounds.REFERENCE, roll: 0 }),
      roll: shift({ pitch: 0, roll: staggerBounds.REFERENCE }),
    };
  }

  /*
   * Prepare the point a leg's knee bends toward: ahead over its foot's heading
   * from where the knee rests under the root.
   * Parameter body: The body.
   * Parameter side: The leg.
   * Returns: The reader of the point, world metres, by the lowered root, world
   * metres, the pelvis's heading, degrees, and the foot's heading, degrees.
   */
  export function prepareKneePole(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
  ): (
    root: IAutoMovieVector3,
    yaw: number,
    heading: number,
  ) => IAutoMovieVector3 {
    const rest: IAutoMovieVector3 =
      body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftLowerLeg
          : AutoMovieEngineBoneIndex.rightLowerLeg
      ]!;
    return (
      root: IAutoMovieVector3,
      yaw: number,
      heading: number,
    ): IAutoMovieVector3 => {
      const pelvis: number = (yaw * Math.PI) / 180;
      const foot: number = (heading * Math.PI) / 180;
      const cosine: number = Math.cos(pelvis);
      const sine: number = Math.sin(pelvis);
      return {
        x: root.x + rest.x * cosine + rest.z * sine + Math.sin(foot),
        y: root.y + rest.y,
        z: root.z - rest.x * sine + rest.z * cosine + Math.cos(foot),
      };
    };
  }

  /*
   * The share of a swing a stepping foot takes to rise clear of the floor: the
   * share of a walking swing its lift takes to set down from the floor's
   * contact height (`walkFoot.prepareSwing`).
   * Parameter body: The body.
   * Returns: The share.
   */
  export function risingOf(
    body: IAutoMovieMotionHumanActionContext["body"],
  ): number {
    return (
      Math.asin(
        Math.sqrt(
          HUMAN_FOOT_BEARING / (staggerBounds.LIFT * body.measure.hipHeight),
        ),
      ) / Math.PI
    );
  }
}

/*
 * The record of `IBendingShiftMore`'s site.
 */
type IBendingShiftMore = {
  pitch: number;
  roll: number;
};

/*
 * The alternatives of `BendingEntryResult`'s site.
 */
type BendingEntryResult = "pitch" | "roll";
