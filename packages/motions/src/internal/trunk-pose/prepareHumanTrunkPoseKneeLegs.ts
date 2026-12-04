import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";
import type { HumanTrunkPoseKneeAtShare } from "./HumanTrunkPoseKneeAtShare";
import type { IHumanTrunkPoseKneeScope } from "./IHumanTrunkPoseKneeScope";
import type { IHumanTrunkPoseKneeShares } from "./IHumanTrunkPoseKneeShares";
import { prepareHumanTrunkPoseAddInclination } from "./prepareHumanTrunkPoseAddInclination";
import { prepareHumanTrunkPoseFooting } from "../../compose/internal/prepareHumanTrunkPoseFooting";
import { prepareHumanTrunkPoseIncline } from "../../compose/internal/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../../compose/internal/prepareHumanTrunkPosePelvisLimit";
import { prepareHumanTrunkPoseTip } from "./prepareHumanTrunkPoseTip";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";

/*
 * A knee crouch's legs at the shares of its movement: the shank's tilt by
 * the ankle's share and the knee's flexion by the knee's, the thigh taking
 * the knee's flexion less the shank's tilt, the heel risen about the toes'
 * joint by what the ankle's range leaves, the feet pivoted there, the hip
 * joints over each ankle from the leg's two lengths, and the trunk inclined
 * on the moved root with the pelvis on its own share (`inclineLed`) and
 * tipped.
 * Parameter scope: What the legs are read from.
 * Returns: The posture at the shares for each inclination at the lowest pose.
 */
export function prepareHumanTrunkPoseKneeLegs(scope: IHumanTrunkPoseKneeScope): HumanTrunkPoseKneeAtShare {
  const {
    body,
    yaw,
    heel,
    dorsiflexion,
    shankTilt,
    thighTilt,
    standing,
  }: IHumanTrunkPoseKneeScope = scope;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  // The shank tilts by the ankle's share, so the ankle never passes the
  // crouching ankle: it takes the shank's tilt until it reaches it, and the
  // heel rises about the toes' joint by the rest.
  function lift(ankle: number): number {
    return Math.max(0, shankTilt * ankle - dorsiflexion);
  }
  const heading: IAutoMovieQuaternion = humanFrameTurn(yaw);

  // A leg held by joint angles alone has no goal to read its foot from: its
  // foot is planted where the posture at the window's opening puts it.
  const footing: ReturnType<typeof prepareHumanTrunkPoseFooting> =
    prepareHumanTrunkPoseFooting(body);
  const stood:
    | Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    | undefined =
    standing.limbs.leftLeg === undefined ||
    standing.limbs.rightLeg === undefined
      ? footing(standing)
      : undefined;

  // The feet at the ankle's ratio: each pivots about its toes' joint by the
  // heel's lift there.
  function prepareFoot(
    side: AutoMovieHumanSide,
    rest: () => IAutoMovieMotionHumanFoot.IPlacement,
  ): (
    goal: IAutoMovieHumanLimbGoal | undefined,
    ankle: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement {
    function flat(
      goal: IAutoMovieHumanLimbGoal | undefined,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return goal === undefined
        ? rest()
        : { ankle: goal.point, rotation: goal.rotation ?? heading };
    }
    if (heel === 0) return flat;
    const socket: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "mtp",
    )();
    const pivot: IAutoMovieMotionHumanFoot.IPivotPoint = {
      type: "offset",
      offset: socket,
    };
    const pivoted: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, pivot);
    return (
      goal: IAutoMovieHumanLimbGoal | undefined,
      ankle: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const standingFoot: IAutoMovieMotionHumanFoot.IPlacement = flat(goal);
      return pivoted(
        AutoMovieEngineVector3.add(
          standingFoot.ankle,
          AutoMovieEngineQuaternion.rotateVector(standingFoot.rotation, socket),
        ),
        humanFootHeading(standingFoot.rotation),
        -lift(ankle),
      );
    };
  }
  const leftFoot: ReturnType<typeof prepareFoot> = prepareFoot(
    "left",
    stood === undefined
      ? (): IAutoMovieMotionHumanFoot.IPlacement => footing(standing).left
      : (): IAutoMovieMotionHumanFoot.IPlacement => stood.left,
  );
  const rightFoot: ReturnType<typeof prepareFoot> = prepareFoot(
    "right",
    stood === undefined
      ? (): IAutoMovieMotionHumanFoot.IPlacement => footing(standing).right
      : (): IAutoMovieMotionHumanFoot.IPlacement => stood.right,
  );
  function placements(
    posture: IAutoMovieMotionHumanPosture,
    ankle: number,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    return {
      left: leftFoot(posture.limbs.leftLeg, ankle),
      right: rightFoot(posture.limbs.rightLeg, ankle),
    };
  }
  const leftGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "left",
  );
  const rightGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "right",
  );
  function feet(
    posture: IAutoMovieMotionHumanPosture,
    placed: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    return {
      ...posture.limbs,
      leftLeg: leftGoal(posture, placed.left, true),
      rightLeg: rightGoal(posture, placed.right, true),
    };
  }
  const inclineLed: ReturnType<typeof prepareHumanTrunkPoseInclineLed> =
    prepareHumanTrunkPoseInclineLed();
  const pelvisLimit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();

  // The hip joints over each ankle at the shares, from the leg's two
  // lengths at their tilts, averaged over the two legs: the shank's by the
  // ankle's share, the thigh's the knee's flexion by the knee's share less
  // the shank's. The standing legs stand a little off the straight vertical
  // leg this places at the start; that difference is carried in by the
  // knee's share, so the root starts where the standing posture puts it and
  // ends where the leg's geometry does.
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  })({ x: 0, y: 0, z: 1 });
  function rad(deg: number): number {
    return (deg * Math.PI) / 180;
  }
  const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = prepareHipJoints(
    body,
  )(standing.root, heading);
  function over(
    ratios: IHumanTrunkPoseKneeShares,
    placed: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = placements(standing, ratios.ankle),
  ): IAutoMovieVector3 {
    const shank: number = rad(shankTilt * ratios.ankle);
    const thigh: number = rad(
      Math.max(
        0,
        (shankTilt + thighTilt) * ratios.knee - shankTilt * ratios.ankle,
      ),
    );
    const vertical: IAutoMovieVector3 = {
      x: 0,
      y: m.shank * Math.cos(shank) + m.thigh * Math.cos(thigh),
      z: 0,
    };
    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      forward,
      m.shank * Math.sin(shank) - m.thigh * Math.sin(thigh),
    );
    function half(
      ankle: IAutoMovieVector3,
      joint: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(ankle, vertical),
        horizontal,
      );
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(hip, joint),
        0.5,
      );
    }
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        { x: 0, y: 0, z: 0 },
        half(placed.left.ankle, joints.left),
      ),
      half(placed.right.ankle, joints.right),
    );
  }
  const start: IAutoMovieVector3 = over({ knee: 0, ankle: 0, pelvis: 0 });
  function move(
    ratios: IHumanTrunkPoseKneeShares,
    placed?: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(over(ratios, placed), start),
      AutoMovieEngineVector3.scale(start, ratios.knee),
    );
  }

  // Bind fixed raw geometry for one set of shares; every inclination still
  // tips the trunk and writes actual current-root knee goals.
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratios: IHumanTrunkPoseKneeShares,
  ): ((
    inclination: number,
  ) => IAutoMovieMotionHumanPosture) => {
    // Moving and tipping the root leave these raw leg goals unchanged.
    // Share only their current placements, rebuilding the actual knees
    // below.
    const placed: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = placements(posture, ratios.ankle);
    const moved: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: AutoMovieEngineVector3.add(
        posture.root,
        move(ratios, posture === standing ? placed : undefined),
      ),
    };
    const limit: number = pelvisLimit(moved.root, yaw, {
      left: placed.left.ankle,
      right: placed.right.ankle,
    });
    const toes: readonly [number, number, number] = [
      heel === 0 ? 0 : lift(ratios.ankle),
      0,
      0,
    ];
    return (
      inclination: number,
    ): IAutoMovieMotionHumanPosture => {
      const inclined: IAutoMovieMotionHumanTrunk.IInclineResult = inclineLed(
        moved.joints,
        inclination,
        ratios.pelvis,
        ratios.knee,
        limit,
      );
      const tipped: IAutoMovieMotionHumanPosture = tip(
        { ...moved, joints: inclined.joints },
        inclined.pitch,
        0,
      );
      return lower({
        ...tipped,
        joints:
          heel === 0
            ? tipped.joints
            : { ...tipped.joints, leftToes: toes, rightToes: toes },
        limbs: feet(tipped, placed),
      });
    };
  };
}

/*
 * A forward trunk inclination whose pelvis keeps its own time: the pelvis
 * takes the rhythm's share of the whole inclination by its own share of the
 * movement, within the room the legs leave it, and the spine takes the rest
 * by the movement's share, plus whatever the pelvis's room turns away. With
 * equal shares it is `incline` of the inclination at that share. A backward
 * inclination is the pelvis alone, by the movement's share.
 * Returns: The reader of the pelvis pitch, degrees, and the joints with the
 * flexion added, from the posture's joints, the trunk's forward inclination at
 * the movement's end, degrees, the pelvis's ratio of its own movement, 0 to 1,
 * the movement's ratio, 0 to 1, which the spine keeps, and the most the pelvis
 * may take now, degrees.
 */
function prepareHumanTrunkPoseInclineLed(): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  inclination: number,
  pelvisRatio: number,
  spineRatio: number,
  pelvisLimit: number,
) => IAutoMovieMotionHumanTrunk.IInclineResult {
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const lumbar: number = HUMAN_TRUNK_POSE_RHYTHM.lumbar / (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax);
  const addSpine: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(lumbar);
  const addChest: ReturnType<typeof prepareHumanTrunkPoseAddInclination> =
    prepareHumanTrunkPoseAddInclination(1 - lumbar);
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisRatio: number,
    spineRatio: number,
    pelvisLimit: number,
  ): IAutoMovieMotionHumanTrunk.IInclineResult => {
    if (inclination <= 0)
      return incline(joints, inclination * spineRatio, pelvisLimit);
    const whole: number = HUMAN_TRUNK_POSE_RHYTHM.pelvis * inclination;
    const wanted: number = whole * pelvisRatio;
    const pelvis: number = Math.max(0, Math.min(wanted, pelvisLimit));
    const spine: number =
      (inclination - whole) * spineRatio + (wanted - pelvis);
    return {
      pitch: pelvis,
      joints: {
        ...joints,
        spine: addSpine(joints.spine, spine),
        chest: addChest(joints.chest, spine),
      },
    };
  };
}
