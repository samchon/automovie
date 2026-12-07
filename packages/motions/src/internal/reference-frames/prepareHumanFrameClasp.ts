import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanSurface } from "./frameHumanSurface";
import { prepareHumanPostureSiteFrame } from "./prepareHumanPostureSiteFrame";

/**
 * A flat clasp before the body on the posture so far, the right hand over the
 * left: the left hand's dorsum, halfway down from the sternum to the waist and
 * the forearm and half a hand ahead of the sternum less half the chest's depth
 * (forearms level ahead of upper arms hanging at the trunk's sides), its +Y
 * up and +Z ahead, for the right palm; for the left hand, its own palm's place
 * one wrist thickness (two forearm radii) below, its +Y down.
 */
export function prepareHumanFrameClasp(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const m: IAutoMovieBodyMeasure = context.body.measure;
  const breast: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = prepareHumanPostureSiteFrame(
    context.body,
    "sternum",
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The right hand lies over the left: its place is the left's dorsum, and
  // the left's is its own palm beneath.
  const upper: boolean = side === "right";
  const y: IAutoMovieVector3 = upper ? up : { x: 0, y: -1, z: 0 };
  const reach: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const lowered: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    -(m.chestHeight - m.waistHeight) / 2,
  );
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    2 * m.forearmRadius,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const sternum: IAutoMovieRigidTransform = breast(posture);
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      sternum.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: outward.x,
      y: 0,
      z: outward.z,
    });
    const dorsum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        sternum.position,
        AutoMovieEngineVector3.scale(ahead, reach),
      ),
      lowered,
    );
    const position: IAutoMovieVector3 = upper
      ? dorsum
      : AutoMovieEngineVector3.subtract(dorsum, wrist);
    return frameHumanSurface(position, y, ahead);
  };
}
