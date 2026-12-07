import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouch,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Lie } from "./prepare-human-touch-laid-lie/Lie";
import { prepareHumanTouchPathReach } from "./prepareHumanTouchPathReach";
import { prepareHumanTouchUprightTip } from "./prepareHumanTouchUprightTip";
import { prepareLayHumanTouchPath } from "./prepareLayHumanTouchPath";

/**
 * What an effector's facing and along axes lie on at a region: the region's
 * normal and the travel's tangent (`tangent`); the normal and the arm's own
 * direction across it (`arm`); the line from the elbow straight into the
 * place, with the along axis on the world's up as nearly as that line allows
 * (`reach`); or the world's up with the effector facing against a level
 * direction, the region's level normal unless one is given (`upright`); or
 * the touched limb's long axis (`facing`) square to the normal (`limb`). An
 * `upright` region facing straight up or down with no direction given, and a
 * `reach` line that runs straight up or down, fall back to the travel's
 * tangent for the along axis.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter lay: What the along axis lies on; the tangent when absent.
 * Parameter elbow: Where the elbow lies, which `arm` and `reach` lay the effector
 * from; the place of least strain when absent.
 * Returns: The reader of the direction the effector faces against and the
 * direction its along axis lies on, world, as `prepareHumanTouchEffectorGoal`
 * takes them (`Lie`).
 */
export function prepareHumanTouchLaidLie(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  lay: IAutoMovieMotionHumanTouch.ITouch["lay"],
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
): Lie {
  if (lay === "arm") {
    const along: ReturnType<typeof prepareLayHumanTouchPath> =
      prepareLayHumanTouchPath(body, side, elbow);
    return (posture, point, normal, travel) => [
      normal,
      along(posture, point, normal, travel),
    ];
  }
  if (lay === "reach") {
    const wayOf: ReturnType<typeof prepareHumanTouchPathReach> =
      prepareHumanTouchPathReach(body, side, elbow);
    return (posture, point, _normal, travel, _facing, from) => {
      // The effector's facing axis runs along that line into the place, and
      // its along axis lies on the world's up as nearly as that allows.
      const way: IAutoMovieVector3 = wayOf(posture, point, from);
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        up,
        AutoMovieEngineVector3.scale(way, AutoMovieEngineVector3.dot(up, way)),
      );
      return [
        AutoMovieEngineVector3.scale(way, -1),
        AutoMovieEngineVector3.length(across) > 1e-6
          ? AutoMovieEngineVector3.normalize(across)
          : travel,
      ];
    };
  }
  if (lay === "limb")
    return (_posture, _point, normal, travel, facing) => {
      // A flat effector lies along the touched limb, square to the normal,
      // where the segment does not curve away under it.
    const axis: IAutoMovieVector3 = facing ?? travel;
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      axis,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(axis, normal),
      ),
    );
    return [
      normal,
      AutoMovieEngineVector3.length(across) > 1e-6
        ? AutoMovieEngineVector3.normalize(across)
        : travel,
    ];
  };
  if (lay !== "upright")
    return (_posture, _point, normal, travel) => [normal, travel];
  return (_posture, _point, normal, travel, facing, _from, lean = 0) => {
    const toward: IAutoMovieVector3 = facing ?? normal;
    const level: number = Math.hypot(toward.x, toward.z);
    if (level <= 1e-6) return [normal, travel];
    const faced: IAutoMovieVector3 = {
      x: toward.x / level,
      y: 0,
      z: toward.z / level,
    };
    // A vessel leaned toward the face, its facing turned with it.
    const turn: IAutoMovieQuaternion = prepareHumanTouchUprightTip(normal)(
      lean,
    );
    return [
      AutoMovieEngineQuaternion.rotateVector(turn, faced),
      AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 }),
    ];
  };
}
