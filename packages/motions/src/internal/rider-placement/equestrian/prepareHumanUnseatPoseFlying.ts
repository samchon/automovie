import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import type {
  IKnockdownFloorFold,
} from "../../human-reaction/fall/knockdown-floor/IKnockdownFloorFold";
import { prepareHeelMountedFoot } from "./prepareHeelMountedFoot";
import { lay } from "./lay";

/*
 * The flying posture: the carried seat blended into a lie or a stand by a
 * ratio, turned to its facing and placed at the root.
 * Parameter body: The body.
 * Parameter from: The posture at the release.
 * Parameter to: The lie or stand.
 * Parameter facing: The final heading, degrees.
 * Returns: A reader of the root now and the ratio, 0 at the release to 1 at
 * the landing, giving the posture, its limb goals carried with the root's
 * motion since the release and unplanted: the saddle's holds are let go
 * without a jump.
 */
export function prepareHumanUnseatPoseFlying(
  body: IAutoMovieMotionHumanBody,
  from: IAutoMovieMotionHumanPosture,
  to: IKnockdownFloorFold,
  facing: number,
): (
  root: IAutoMovieVector3,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // The joints of either posture, from's first, each bone once.
  const bones: string[] = [
    ...Object.keys(from.joints),
    ...Object.keys(to.joints),
  ].filter(
    (value: string, at: number, list: readonly string[]): boolean =>
      list.indexOf(value) === at,
  );
  const blends: IBlend[] = (
    bones as (keyof IAutoMovieMotionHumanPosture["joints"])[]
  ).map(
    (bone: keyof IAutoMovieMotionHumanPosture["joints"]): IBlend => ({
      bone,
      a: from.joints[bone] ?? [0, 0, 0],
      b: (to.joints as IAutoMovieMotionHumanPosture["joints"])[bone] ?? [
        0, 0, 0,
      ],
    }),
  );
  const turn: number = AutoMovieEngineMath.wrapDegrees(facing - from.yaw);
  const fromHeading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading(from),
  );
  // Each limb that held the saddle, with its goal's place relative to the root at the release.
  const goals: IHeld[] = (
    Object.entries(from.limbs) as [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal][]
  ).map(
    ([limb, goal]: [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal]): IHeld => ({
      limb,
      goal,
      point: AutoMovieEngineVector3.subtract(goal.point, from.root),
      bend: AutoMovieEngineVector3.subtract(goal.bend, from.root),
    }),
  );
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const leftFoot: ReturnType<typeof prepareHeelMountedFoot> =
    prepareHeelMountedFoot(
      body,
      "left",
      AutoMovieEngineAnkleDorsiflexion.unloaded,
    );
  const rightFoot: ReturnType<typeof prepareHeelMountedFoot> =
    prepareHeelMountedFoot(
      body,
      "right",
      AutoMovieEngineAnkleDorsiflexion.unloaded,
    );
  return (
    root: IAutoMovieVector3,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, a, b } of blends)
      joints[bone] = [
        a[0] + (b[0] - a[0]) * ratio,
        a[1] + (b[1] - a[1]) * ratio,
        a[2] + (b[2] - a[2]) * ratio,
      ];
    const shown: IAutoMovieMotionHumanPosture = {
      ...from,
      root,
      yaw: from.yaw + turn * ratio,
      pitch: from.pitch + (to.pitch - from.pitch) * ratio,
      roll: from.roll * (1 - ratio),
      joints,
      limbs: {},
    };
    // The limbs that held the saddle let go but keep their place on the body: each goal is carried by the root's own motion since the release, unplanted, so nothing jumps.
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      humanPostureHeading(shown),
      fromHeading,
    );
    let limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, goal, point, bend } of goals)
      limbs = lay(limbs, limb, {
        ...goal,
        point: AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineQuaternion.rotateVector(carry, point),
        ),
        bend: AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineQuaternion.rotateVector(carry, bend),
        ),
        ...(goal.rotation === undefined
          ? {}
          : {
              rotation: AutoMovieEngineQuaternion.multiply(
                carry,
                goal.rotation,
              ),
            }),
        planted: false,
      });
    // A foot let go of its stirrup bears no weight: it turns toes-down about its ball as far as the shank leans past the unloaded dorsiflexion.
    const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
      shown.root,
      humanPostureHeading(shown),
      shown.joints.hips,
    );
    if (limbs.leftLeg !== undefined)
      limbs = lay(limbs, "leftLeg", leftFoot(limbs.leftLeg, hips.left));
    if (limbs.rightLeg !== undefined)
      limbs = lay(limbs, "rightLeg", rightFoot(limbs.rightLeg, hips.right));
    return { ...shown, limbs };
  };
}

/*
 * A joint's angles at the release and at the end of the flight.
 */
interface IBlend {
  bone: keyof IAutoMovieMotionHumanPosture["joints"];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}

/*
 * A limb that held the saddle: its goal and where the goal's point and bend lie
 * from the root at the release.
 */
interface IHeld {
  limb: AutoMovieHumanLimb;
  goal: IAutoMovieHumanLimbGoal;
  point: IAutoMovieVector3;
  bend: IAutoMovieVector3;
}
