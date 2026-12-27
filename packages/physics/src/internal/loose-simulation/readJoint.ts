import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { solveDense } from "../free-flight/solveDense";
import { turnInto } from "../influence/turnInto";
import type { IJointPose } from "./IJointPose";
import type { IJointReading } from "./IJointReading";
import type { ILooseJoint } from "./ILooseJoint";
import { multiplyTurns } from "./multiplyTurns";
import { poseJoint } from "./poseJoint";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";
import { turnAbout } from "./turnAbout";

/** Most rounds until the coordinates fit the two frames. Each squares the miss of the one before. */
const ROUNDS: number = 8;

/** Radians, or shares of the lever, below which the coordinates fit. */
const FITS: number = 1 / 1_099_511_627_776;

/** Share of its length below which what is left of a direction is rounding. */
const LEFT: number = 1 / 1_024;

/**
 * Read the coordinates of a joint from two frames, and by how much both miss it.
 *
 * The coordinates are those of the nearest pose that the joint can take, where a turn counts
 * by the lever of the joint. What is left is a miss in the directions that it holds closed.
 *
 * @param joint The frame of the joint in the world.
 * @param child The frame of the link that it moves.
 * @param last The coordinates before, from which they go on. So a turn may go round and round.
 */
export function readJoint(
  { motion, lever }: ILooseJoint,
  joint: Float64Array,
  child: Float64Array,
  last: readonly number[],
): IJointReading {
  const place: readonly number[] = turnInto(
    joint,
    0,
    child[0] - joint[0],
    child[1] - joint[1],
    child[2] - joint[2],
  );
  const [x, y, z, w] = readFrameTurn(joint);
  const turn: readonly [number, number, number, number] = multiplyTurns(
    [-x, -y, -z, w],
    readFrameTurn(child),
  );
  let values: readonly number[] = motion.type === "ball"
    ? readBall(motion, turn, last[2])
    : last;
  let pose: IJointPose = poseJoint(motion, values);
  let missed: readonly number[] = missOf(place, turn, pose, lever);
  for (
    let round: number = 0;
    motion.type === "axes" && values.length > 0 && round < ROUNDS;
    ++round
  ) {
    const steps: readonly number[] = share(pose.moves, lever).map((row) =>
      dot(row, missed),
    );
    values = values.map((value, k) => value + steps[k]);
    pose = poseJoint(motion, values);
    missed = missOf(place, turn, pose, lever);
    if (Math.max(...steps.map(Math.abs)) <= FITS) break;
  }

  // An even set of directions that is square to all movements of the joint.
  const taken: number[][] = [];
  function rest(direction: readonly number[]): number[] {
    let left: number[] = [...direction];
    // Twice, so that rounding leaves nothing of the first ones.
    for (const one of [...taken, ...taken]) {
      const along: number = dot(left, one);
      left = left.map((value, k) => value - along * one[k]);
    }
    return left;
  }
  function take(direction: readonly number[]): void {
    const left: number[] = rest(direction);
    const size: number = Math.sqrt(dot(left, left));
    if (size > LEFT * Math.sqrt(dot(direction, direction)))
      taken.push(left.map((
      value,
    ) => value / size));
  }
  for (const move of pose.moves) take(weigh(move, lever));
  const open: number = taken.length;
  // The direction of which most is left goes first, so no small rest is blown up.
  while (taken.length < 6) {
    const units: readonly number[][] = Array.from({ length: 6 }, (_, k) =>
      Array.from({ length: 6 }, (_value, other) => (k === other ? 1 : 0)),
    );
    const lefts: readonly (readonly number[])[] = units.map(rest);
    const sizes: readonly number[] = lefts.map((left) => dot(left, left));
    const most: number = Math.max(...sizes);
    const size: number = Math.sqrt(most);
    taken.push(lefts[sizes.indexOf(most)].map((value) => value / size));
  }
  const closed: readonly (readonly number[])[] = taken.slice(open);
  return {
    values,
    shares: share(pose.moves, lever).map((row) => weigh(row, lever)),
    closed: closed.map((row) => weigh(row, lever)),
    misses: closed.map((row) => dot(row, missed)),
  };
}

function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum: number = 0;
  for (let k: number = 0; k < a.length; ++k) sum += a[k] * b[k];
  return sum;
}

/** Let a turn count by the lever, so that all six numbers are metres. */
function weigh(move: readonly number[], lever: number): readonly number[] {
  return move.map((value, k) => (k < 3 ? value : value * lever));
}

/** What of each coordinate is in a movement whose six numbers are metres: the nearest one for the rest. */
function share(
  moves: readonly (readonly number[])[],
  lever: number,
): readonly (readonly number[])[] {
  if (moves.length === 0) return [];
  const own: readonly (readonly number[])[] = moves.map((move) =>
    weigh(move, lever),
  );
  const squares: Float64Array = Float64Array.from(
    own.flatMap((one) => own.map((other) => dot(one, other))),
  );
  const solved: readonly number[] = [...solveDense(squares, own.flat(), 6)];
  return own.map((_, row) => solved.slice(6 * row, 6 * (row + 1)));
}

/** From a pose of the joint to the one that there is, six numbers in metres. */
function missOf(
  place: readonly number[],
  turn: readonly [number, number, number, number],
  pose: IJointPose,
  lever: number,
): readonly number[] {
  const [x, y, z, w] = pose.turn;
  const off: readonly number[] = readTurn(multiplyTurns(turn, [-x, -y, -z, w]));
  return [
    ...place.map((value, axis) => value - pose.place[axis]),
    ...off.map((value) => value * lever),
  ];
}

/** Split an attitude into the swing of an axis and the twist about it. */
function readBall(
  { axis, side }: IAutoMovieRigJointBall,
  turn: readonly [number, number, number, number],
  last: number,
): readonly number[] {
  const along: number = turn[0] * axis.x + turn[1] * axis.y + turn[2] * axis.z;
  const size: number = Math.sqrt(along * along + turn[3] * turn[3]);
  // Swung by half a turn, every twist fits, so the last one is kept.
  const twist: number = size > 0 ? 2 * Math3.atan2(along, turn[3]) : last;
  const [x, y, z, w] = turnAbout(
    twist * axis.x,
    twist * axis.y,
    twist * axis.z,
  );
  const swing: readonly number[] = readTurn(
    multiplyTurns(turn, [-x, -y, -z, w]),
  );
  const up: readonly number[] = [
    axis.y * side.z - axis.z * side.y,
    axis.z * side.x - axis.x * side.z,
    axis.x * side.y - axis.y * side.x,
  ];
  const rounds: number = Math.round((last - twist) / (2 * Math.PI));
  return [
    dot(swing, [side.x, side.y, side.z]),
    dot(swing, up),
    twist + 2 * Math.PI * rounds,
  ];
}
