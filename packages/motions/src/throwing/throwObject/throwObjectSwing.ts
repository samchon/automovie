import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanElbowPlace } from "../../compose/internal/motionHumanElbowPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * The swing of a ball arm.
 * Parameter body: The body.
 * Parameter side: The ball arm.
 * Parameter style: The throw's style.
 * Returns: The windup and elbow writers.
 */
export function throwObjectSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
): throwObjectSwing.ISwing {
  // The hand passes clear of the chest by the forearm's radius and the
  // hand's half thickness, the wrist's own radius standing for it.
  const { chestBreadth, forearmRadius, stature, chestHeight } = body.measure;
  const clearance: number = 2 * forearmRadius;
  const radius: number = chestBreadth / 2 + clearance;
  const resolve = prepareResolveHumanPosture(body);
  const frames = preparePoseBones(body, ["chest"]);
  return {
    windup: (
      posture: IAutoMovieMotionHumanPosture,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      ratio: number,
    ): IAutoMovieVector3 => {
      const chest: IAutoMovieVector3 = frames(
        resolve({ ...posture, limbs: {} }).pose,
      )[AutoMovieEngineBoneIndex.chest]!.worldPosition;

      // The trunk and the head above it stand as one upright column about
      // the chest, up to the crown and the hand's clearance over it: the
      // line's nearest approach to it is measured across the floor, so a
      // line drawn over the chest, through the face, is caught as one
      // through the trunk is.
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
      const flat: IAutoMovieVector3 = { x: line.x, y: 0, z: line.z };
      const span: number = AutoMovieEngineVector3.dot(flat, flat);
      const s: number =
        span > 1e-12
          ? Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(chest, from),
                  flat,
                ) / span,
              ),
            )
          : 0;
      const nearest: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        from,
        AutoMovieEngineVector3.scale(line, s),
      );
      const away: IAutoMovieVector3 = {
        x: nearest.x - chest.x,
        y: 0,
        z: nearest.z - chest.z,
      };
      // Summed from the chest in this order, whose rounding the crown has.
      const crown: number = chest.y + stature - chestHeight + clearance;
      const depth: number = radius - AutoMovieEngineVector3.length(away);
      if (depth <= 0 || nearest.y > crown)
        return AutoMovieEngineVector3.prepareLerp(from, to)(ratio);

      // The detour leaves the column across the floor, at the height the
      // line has there, around the front: an arm carries its hand past the
      // face, never behind the head. A line passing behind the axis is
      // mirrored to the front, and the heading is added by how deep the
      // line enters, so the side turns continuously to straight ahead as
      // the line nears the axis.
      const ahead: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: ORIGIN,
        yaw: posture.yaw,
      })(AHEAD);
      const behind: number = Math.min(
        0,
        AutoMovieEngineVector3.dot(away, ahead),
      );
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            away,
            AutoMovieEngineVector3.scale(ahead, 2 * behind),
          ),
          AutoMovieEngineVector3.scale(ahead, depth),
        ),
      );
      const clear: IAutoMovieVector3 = {
        x: chest.x + out.x * radius,
        y: nearest.y,
        z: chest.z + out.z * radius,
      };
      // A quadratic through `clear` at its middle.
      const control: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(clear, 2),
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
      );
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(from, (1 - ratio) * (1 - ratio)),
          AutoMovieEngineVector3.scale(control, 2 * ratio * (1 - ratio)),
        ),
        AutoMovieEngineVector3.scale(to, ratio * ratio),
      );
    },
    elbow: prepareElbow(body, side, style),
  };
}

/*
 * The ball arm's elbow, placed for a bowl alone.
 */
function prepareElbow(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
): throwObjectSwing.ISwing["elbow"] {
  if (style !== "bowling")
    return (
      _posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ): IAutoMovieHumanLimbGoal => goal;
  const place = prepareHumanElbowPlace(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal => {
    const right: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: ORIGIN,
      yaw: posture.yaw,
    })(RIGHT);
    return place(
      posture,
      goal,
      (along: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.cross(along, right),
    );
  };
}

/*
 * The origin of a heading's directions.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * Straight ahead of the performer.
 */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The performer's right.
 */
const RIGHT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/*
 * The ball arm's way around the body.
 *
 * The windup carries the hand from where it held the prop to the chamber. A
 * straight line between them may pass through the trunk or the head (a rod held
 * across the body drawn back over the throwing shoulder), so when the line
 * comes nearer the upright column of the trunk and head, measured across the
 * floor from the chest up to the crown, than the chest's half breadth and the
 * forearm's and hand's own thickness (twice the forearm's radius), the hand is
 * carried on a quadratic curve through the point that clearance away from the
 * chest's axis at the line's height there, around the front of the body: the
 * side the line passes when it passes ahead of the axis, turning to straight
 * ahead as the line nears the axis.
 *
 * An underarm bowl swings nearly straight in the plane of the delivery, so its
 * elbow names no side of the line from the shoulder to the wrist and the hand's
 * rotation may flip it. Its elbow is placed (`motionHumanElbowPlace`)
 * toward the olecranon, which stays behind the arm in that plane: behind it as
 * the arm hangs, below it as it swings ahead, the arm's direction crossed with
 * the performer's right. Other styles keep the elbow their own track found.
 */
export namespace throwObjectSwing {
  /*
   * The swing's writers.
   */
  export interface ISwing {
    /*
     * The windup's grip point.
     * Parameter posture: The posture the arm is written into.
     * Parameter from: Where the grip starts, world metres.
     * Parameter to: The chamber, world metres.
     * Parameter ratio: The windup's ratio, 0 to 1.
     * Returns: World metres.
     */
    windup(
      posture: IAutoMovieMotionHumanPosture,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      ratio: number,
    ): IAutoMovieVector3;

    /*
     * The ball arm's goal with its elbow placed for a bowl.
     * Parameter posture: The posture the goal is written into.
     * Parameter goal: The arm goal from the throw's track.
     * Returns: The goal.
     */
    elbow(
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ): IAutoMovieHumanLimbGoal;
  }
}
