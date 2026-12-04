import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRange,
  IAutoMovieMotionHumanRise,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanTouchStanceMoves } from "./IHumanTouchStanceMoves";
import type { IHumanTouchStanceMovesScope } from "./IHumanTouchStanceMovesScope";
import { prepareCheckHumanReach } from "../../compose/internal/prepareCheckHumanReach";
import { prepareHumanRangeDegrees } from "../../compose/internal/prepareHumanRangeDegrees";
import { prepareHumanRiseFoot } from "../../compose/internal/prepareHumanRiseFoot";
import { prepareHumanRiseLift } from "../../compose/internal/prepareHumanRiseLift";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";

/*
 * The posture moves of a touch stance
 * (`AutoMovieMotionHumanTouchStance.solve`): the working girdle lifted and the
 * heels raised, the trunk turned about its long axis, the turn toward a wrist
 * or a point off to the side, the middle of the shoulders and the raised feet
 * fitted, read from the stance's props, body, feet, working shoulder and reach
 * check.
 * Parameter scope: What the stance builds the moves from.
 * Returns: The moves.
 */
export function prepareMotionHumanTouchStanceMoves(
  scope: IHumanTouchStanceMovesScope,
): IHumanTouchStanceMoves {
  const { props, body, feet, shoulder }: IHumanTouchStanceMovesScope = scope;
  // A posture with the working girdle lifted and the heels raised.
  function moved(
    ankles: IAutoMovieMotionHumanRise.Stance | undefined = feet,
  ): ReturnType<IHumanTouchStanceMoves["moved"]> {
    const lift: ReturnType<typeof prepareHumanRiseLift> | undefined =
      ankles === undefined ? undefined : prepareHumanRiseLift(body, ankles);
    return (
      posture: IAutoMovieMotionHumanPosture,
      girdle: number,
      degrees: number,
      weight: number = 1,
    ): IAutoMovieMotionHumanPosture => {
      posture = props.girdles?.(posture, weight) ?? posture;
      const was: readonly [number, number, number] = posture.joints[
        shoulder
      ] ?? [0, 0, 0];
      return {
        ...posture,
        root:
          lift === undefined || degrees === 0
            ? posture.root
            : AutoMovieEngineVector3.add(posture.root, lift(degrees)),
        joints:
          girdle === 0
            ? posture.joints
            : {
                ...posture.joints,
                [shoulder]: [was[0], was[1] + girdle, was[2]],
              },
      };
    };
  }

  // The trunk turned about its long axis, the lumbar and the thoracic spine
  // each taking the share of the turn their own twist range holds.
  const external: ITwist = prepareTwist("external");
  const internal: ITwist = prepareTwist("internal");
  function twisted(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return posture;
    const { spine, chest, total }: ITwist = degrees > 0 ? external : internal;
    const lumbar: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    const thoracic: readonly [number, number, number] = posture.joints
      .chest ?? [0, 0, 0];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: [lumbar[0], lumbar[1], lumbar[2] + (degrees * spine) / total],
        chest: [
          thoracic[0],
          thoracic[1],
          thoracic[2] + (degrees * chest) / total,
        ],
      },
    };
  }

  // The turn toward a wrist off to the side: the heading's angle to the
  // line from the shoulder to the wrist across the floor, positive toward
  // the left as the spine's twist is, within the two bones' whole range.
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(
      body,
      props.side === "left" ? "leftArm" : "rightArm",
    );
  function toward(posture: IAutoMovieMotionHumanPosture): number {
    const wrist: IAutoMovieVector3 = props.wrist(posture, 0);
    return angleTo(posture, check(posture, wrist).root, wrist);
  }

  // The heading's angle to the line from a point to another across the
  // floor, within the two bones' whole range.
  function angleTo(
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): number {
    const yaw: number = (posture.yaw * Math.PI) / 180;
    const dx: number = point.x - from.x;
    const dz: number = point.z - from.z;
    const left: number = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const ahead: number = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const angle: number = (Math.atan2(left, ahead) * 180) / Math.PI;
    const { range }: ITwist = angle > 0 ? external : internal;
    return Math.max(-range, Math.min(range, angle));
  }

  // The middle of the shoulder joints on a posture, world metres.
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const shoulderBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_SHOULDERS,
  );
  function shoulders(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const bones: IAutoMovieResolvedBones = shoulderBones(resolve(posture).pose);
    return AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
  }

  /*
   * Fits the same raised feet for the planned key and for display.
   */
  const leftGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "left",
  );
  const rightGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "right",
  );
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  function planted(
    ankles: IAutoMovieMotionHumanRise.Stance,
  ): ReturnType<IHumanTouchStanceMoves["planted"]> {
    const leftFoot: ReturnType<typeof prepareHumanRiseFoot> =
      prepareHumanRiseFoot(body, "left", ankles.left);
    const rightFoot: ReturnType<typeof prepareHumanRiseFoot> =
      prepareHumanRiseFoot(body, "right", ankles.right);
    return (
      posture: IAutoMovieMotionHumanPosture,
      degrees: number,
    ): IAutoMovieMotionHumanPosture => {
      const left: IAutoMovieHumanLimbGoal = leftGoal(
        posture,
        leftFoot(degrees),
        true,
      );
      const right: IAutoMovieHumanLimbGoal = rightGoal(
        posture,
        rightFoot(degrees),
        true,
      );
      const raised: IAutoMovieMotionHumanPosture = {
        ...posture,
        joints: {
          ...posture.joints,
          leftToes: [degrees, 0, 0],
          rightToes: [degrees, 0, 0],
        },
        limbs: { ...posture.limbs, leftLeg: left, rightLeg: right },
      };
      return { ...raised, root: lower(raised).root };
    };
  }
  return { moved, twisted, toward, angleTo, shoulders, planted };
}

/*
 * The spine's bones a turn of the trunk toward a wrist off to the side twists,
 * the lumbar and the thoracic spine: the full range of each in one sense, their
 * sum, and the sum of their sizes.
 */
interface ITwist {
  spine: number;
  chest: number;
  total: number;
  range: number;
}

function prepareTwist(motion: IAutoMovieMotionHumanRange.Motion): ITwist {
  const spine: number = prepareHumanRangeDegrees("spine", motion)("full");
  const chest: number = prepareHumanRangeDegrees("chest", motion)("full");
  return {
    spine,
    chest,
    total: 0 + spine + chest,
    range: 0 + Math.abs(spine) + Math.abs(chest),
  };
}
