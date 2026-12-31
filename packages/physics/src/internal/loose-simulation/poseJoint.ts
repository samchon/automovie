import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigJointAxes,
  IAutoMovieRigJointBall,
  IAutoMovieRigJointMotion,
} from "@automovie/interface";

import type { IJointPose } from "./IJointPose";
import { multiplyTurns } from "./multiplyTurns";
import { turnAbout } from "./turnAbout";

/** Radians below which the limits for no angle stand for formulas that would divide by it. */
const SMALL: number = 1 / 1_024;

/**
 * Pose what a joint moves at values of its coordinates, radians and metres.
 *
 * @reference Murray, Li and Sastry, A Mathematical Introduction to Robotic Manipulation,
 *   1994, chapter 2: the turn that follows from a change of a rotation vector.
 */
export function poseJoint(
  motion: IAutoMovieRigJointMotion,
  values: readonly number[],
): IJointPose {
  return motion.type === "ball"
    ? poseBall(motion, values)
    : poseAxes(motion, values);
}

/** The child after all axes of a joint, each carried by those before it. */
function poseAxes(
  { axes }: IAutoMovieRigJointAxes,
  values: readonly number[],
): IJointPose {
  let turn: [number, number, number, number] = [0, 0, 0, 1];
  let place: readonly number[] = [0, 0, 0];
  const lines: { readonly way: readonly [number, number, number]; readonly from: readonly number[]; readonly turns: boolean }[] = [];
  for (const [k, { motion, direction: { x, y, z } }] of axes.entries()) {
    const way: readonly [number, number, number] = turned(turn, [x, y, z]);
    lines.push({ way, from: place, turns: motion === "turn" });
    if (motion === "turn")
      turn =
        multiplyTurns(turnAbout(values[k] * way[0], values[k] * way[1], values[k] * way[2]), turn);
    else place = place.map((value, axis) => value + values[k] * way[axis]);
  }
  return {
    place,
    turn,
    moves: lines.map(({ way, from, turns }) => {
      if (!turns) return [...way, 0, 0, 0];
      return [
        ...AutoMovieGeometryVectorsOperations.cross(way, place.map((value, axis) => value - from[axis])),
        ...way,
      ];
    }),
  };
}

/** The child of a ball, and how it turns with each coordinate. */
function poseBall(
  { axis, side }: IAutoMovieRigJointBall,
  [a, b, twist]: readonly number[],
): IJointPose {
  const right: readonly number[] = [side.x, side.y, side.z];
  const up: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(
    [axis.x, axis.y, axis.z],
    right,
  );
  const swing: readonly number[] = right.map(
    (value, k) => a * value + b * up[k],
  );
  const angle: number = Math.sqrt(a * a + b * b);
  const whole: readonly [number, number, number, number] = turnAbout(
    swing[0],
    swing[1],
    swing[2],
  );
  const [first, second]: readonly number[] = angle < SMALL
    ? [1 / 2, 1 / 6]
    : [
        (1 - AutoMovieGeometryMath.cos(angle)) / (angle * angle),
        (angle - AutoMovieGeometryMath.sin(angle)) / (angle * angle * angle),
      ];
  function turnFor(way: readonly number[]): readonly number[] {
    const once: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(swing, way);
    const twice: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(swing, once);
    return way.map((value, k) => value + first * once[k] + second * twice[k]);
  }
  return {
    place: [0, 0, 0],
    turn: multiplyTurns(
      whole,
      turnAbout(twist * axis.x, twist * axis.y, twist * axis.z),
    ),
    moves: [
      [0, 0, 0, ...turnFor(right)],
      [0, 0, 0, ...turnFor(up)],
      [0, 0, 0, ...turned(whole, [axis.x, axis.y, axis.z])],
    ],
  };
}

/** Turn a vector by a unit quaternion. */
function turned(
  turn: readonly [number, number, number, number],
  way: readonly number[],
): readonly [number, number, number] {
  const once: readonly number[] = AutoMovieGeometryVectorsOperations.cross(turn, way).map((value) => 2 * value);
  const twice: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(turn, once);
  const [x, y, z]: readonly number[] = way.map(
    (value, k) => value + turn[3] * once[k] + twice[k],
  );
  return [x, y, z];
}
