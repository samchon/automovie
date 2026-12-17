import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../../arm-pose-planning/prepareFitHumanLimb";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareWithin } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import { COMMAND } from "./COMMAND";
import type { IHumanPinchKey } from "./IHumanPinchKey";

/**
 * Keep one roll about the opposed pads throughout a straight slider stroke.
 *
 * The elbow fit clears the forearm. Its upper arm can still cross the trunk.
 * Check both fitted stops before retaining the grasp, starting with the
 * entered roll. For an obstruction, generate grasps about the line through
 * both pads, in order of angular distance from the entry hand. The shortest
 * swing aligns the opposition axes, leaving a full turn about the world axis.
 * Use the same angular grid as the arm's swivel and test each pose after IK.
 *
 * @see https://github.com/moveit/moveit_task_constructor/blob/8762faeab1/core/src/stages/generate_grasp_pose.cpp#L135-L174
 * @see https://github.com/moveit/moveit_task_constructor/blob/8762faeab1/core/src/stages/compute_ik.cpp
 */
export function preparePinchStroke(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  pinch: IAutoMovieMotionHumanHand.IPinched,
  entry: IAutoMovieRigidTransform,
  gap: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  width: number,
  reach: number,
  first: IHumanPinchKey,
  last: IHumanPinchKey,
): IAutoMovieResult<readonly [IHumanLimbKey, IHumanLimbKey], IAutoMovieMotionError, null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
  );
  const place: ReturnType<typeof prepareHumanColliderPlacement> = prepareHumanColliderPlacement(
    body,
  );
  const count: number = body.tangle.parts.length;
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const moving: boolean[] = body.tangle.parts.map(
    ({ bone }: (typeof body.tangle.parts)[number]): boolean =>
      bone === `${side}UpperArm` || bone === `${side}LowerArm`,
  );
  function involved(index: number): boolean {
    return moving[Math.floor(index / count)]! || moving[index % count]!;
  }
  const within: ReturnType<typeof prepareWithin> = prepareWithin(
    body.tangle,
    [],
    involved,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    first.goal.rotation,
    pinch.contact,
  );
  const warnings: IAutoMovieMotionError[] = [];
  function stop(
    { shoulder, ...key }: IHumanPinchKey,
  ): (
    rotation: IAutoMovieQuaternion,
    shift: IAutoMovieVector3,
  ) => IHumanLimbKey | undefined {
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      key.goal.point,
      offset,
    );
    return (
      rotation: IAutoMovieQuaternion,
      shift: IAutoMovieVector3,
    ): IHumanLimbKey | undefined => {
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        key.goal.point,
        shift,
      );
      if (
        AutoMovieCoreVector3.distance(shoulder, point) >
        reach + AutoMovieCoreFilmTolerance.REFINEMENT
      )
        return undefined;
      const goal: IHumanLimbKey["goal"] = { ...key.goal, point, rotation };
      context.work?.({
        kind: "fit",
        operation: "fitHumanLimb",
        command: COMMAND,
      });
      const result: ReturnType<typeof fit> = fit(
        key.pose,
        goal,
        [],
        undefined,
        undefined,
        context.offset + key.time,
      );
      if (!result.success || result.value.seed === null) return undefined;
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        result.value.pose,
      );
      const wrist: IAutoMovieResolvedBone = bones[hand]!;
      const middle: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        wrist.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(
          wrist.worldRotation,
          pinch.contact,
        ),
      );
      const error: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        middle,
        centre,
      );
      const direction: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        wrist.worldRotation,
        pinch.axis,
      );
      const spread: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.scale(direction, width),
        gap,
      );
      for (const sign of [-0.5, 0.5])
        if (
          AutoMovieCoreVector3.length(AutoMovieCoreVector3.addScaled(error, spread, sign)) >
          AutoMovieCoreFilmTolerance.SITE
        )
          return undefined;
      // Reserve the arm trajectory's interpolation margin on the approach
      // and release. The deepest contact can occur just outside the hold.
      for (const reading of within(place(bones), []))
        if (reading.depth > HUMAN_ARM_TRAJECTORY_DEPTH) return undefined;
      warnings.push(...(result.warnings ?? []));
      return { ...key, goal, fitted: result.value.seed };
    };
  }
  const capture: ReturnType<typeof stop> = stop(first);
  const release: ReturnType<typeof stop> = stop(last);
  for (const rotation of rotations()) {
    warnings.length = 0;
    const shift: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      offset,
      AutoMovieCoreQuaternion.rotateVector(rotation, pinch.contact),
    );
    const end: IHumanLimbKey | undefined = release(rotation, shift);
    if (end === undefined) continue;
    const start: IHumanLimbKey | undefined = capture(rotation, shift);
    if (start !== undefined)
      return { success: true, value: [start, end], ...(warnings.length ? { warnings } : {}) };
  }
  return refuseHumanMotion({
    kind: "reach", axis: "fastener", value: gap,
    reason: `no sampled ${side} pinch keeps both pads on the slider and the arm clear at both stops`,
    fix: "move or turn the fastener so the arm can hold the full stroke",
  }, context.offset + last.time, last.goal.point);

  function* rotations(): Iterable<IAutoMovieQuaternion> {
    yield first.goal.rotation;
    const closest: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreMath.rotationBetween(
        AutoMovieCoreQuaternion.rotateVector(entry.rotation, pinch.axis),
        axis,
      ),
      entry.rotation,
    );
    yield closest;
    const spin: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
      AutoMovieCoreQuaternion.prepareAxisAngle(axis);
    const step: number = AutoMovieCoreHingedArmSwivel.STEP;
    for (let turn: number = step; turn <= 180; turn += step) {
      yield AutoMovieCoreQuaternion.multiply(spin(turn), closest);
      if (turn < 180)
        yield AutoMovieCoreQuaternion.multiply(spin(-turn), closest);
    }
  }
}
