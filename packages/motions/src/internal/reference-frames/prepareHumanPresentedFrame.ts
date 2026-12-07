import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchEffectorGoal } from "../touch-placement/prepareHumanTouchEffectorGoal";
import { humanFrameTurn } from "./humanFrameTurn";
import { prepareHumanFramePoint } from "./prepareHumanFramePoint";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanPostureSiteFrame } from "./prepareHumanPostureSiteFrame";
import { readHumanPostureRootFrame } from "./readHumanPostureRootFrame";

/** Fit the presenting arm once and keep the resulting skin frame on the root. */
export function prepareHumanPresentedFrame(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  // The across-waist palm goal in touchPresented.ts at
  // eb9a001caed3a263b994c92a27c0cd49d8ac988f.
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!;
  const point: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: entry.root,
    yaw: entry.yaw,
  })({
    x: 0,
    y: (hips.y + shoulder.y) / 2,
    z: hips.z + body.measure.forearm,
  });
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(entry.yaw),
    { x: side === "left" ? -1 : 1, y: 0, z: 0 },
  );
  const goal: IAutoMovieHumanLimbGoal = prepareHumanTouchEffectorGoal(
    body,
    side,
    { surface: "palm", shape: "flat" },
  )(point, { x: 0, y: 1, z: 0 }, across, AutoMovieMotionHumanBend.prepareHang(body, side)(entry));
  const site = prepareHumanPostureSiteFrame(
    body,
    side === "left" ? "forearmLeft" : "forearmRight",
  );
  return AutoMovieEngineRigidTransform.prepareRelative(readHumanPostureRootFrame(entry))(
    site({ ...entry, limbs: { ...entry.limbs, [`${side}Arm`]: goal } }),
  );
}
