import { AutoMovieGeometryMath } from "@automovie/geometry";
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
  let solvedShares: readonly (readonly number[])[] | null = null;
  for (
    let round: number = 0;
    motion.type === "axes" && values.length > 0 && round < ROUNDS;
    ++round
  ) {
    const currentShares: readonly (readonly number[])[] = share(pose.moves, lever);
    let maxStep: number = 0;
    const nextValues: number[] = new Array<number>(values.length);
    for (let k: number = 0; k < values.length; ++k) {
      const step: number = dot(currentShares[k]!, missed);
      const absStep: number = Math.abs(step);
      if (absStep > maxStep) maxStep = absStep;
      nextValues[k] = values[k]! + step;
    }
    values = nextValues;
    if (maxStep === 0) {
      solvedShares = currentShares;
      break;
    }
    pose = poseJoint(motion, values);
    missed = missOf(place, turn, pose, lever);
    if (maxStep <= FITS) break;
  }

  // An even set of directions that is square to all movements of the joint.
  const taken: Float64Array[] = [];
  const restInto = (direction: ArrayLike<number>, out: Float64Array): void => {
    for (let k: number = 0; k < 6; ++k) out[k] = direction[k]!;
    // Twice, so that rounding leaves nothing of the first ones.
    for (let pass: number = 0; pass < 2; ++pass)
      for (let t: number = 0; t < taken.length; ++t) {
        const one: Float64Array = taken[t]!;
        let along: number = 0;
        for (let k: number = 0; k < 6; ++k) along += out[k]! * one[k]!;
        for (let k: number = 0; k < 6; ++k) out[k] -= along * one[k]!;
      }
  };
  const take = (direction: readonly number[]): void => {
    const left: Float64Array = new Float64Array(6);
    restInto(direction, left);
    const size: number = Math.sqrt(dot(left, left));
    if (size > LEFT * Math.sqrt(dot(direction, direction))) {
      for (let k: number = 0; k < 6; ++k) left[k] /= size;
      taken.push(left);
    }
  };
  for (const move of pose.moves) take(weigh(move, lever));
  const open: number = taken.length;
  // The direction of which most is left goes first, so no small rest is blown up.
  const candidate: Float64Array = new Float64Array(6);
  const best: Float64Array = new Float64Array(6);
  while (taken.length < 6) {
    let most: number = -1;
    for (let k: number = 0; k < 6; ++k) {
      restInto(UNITS[k]!, candidate);
      const sizeSq: number = dot(candidate, candidate);
      if (sizeSq > most) {
        most = sizeSq;
        best.set(candidate);
      }
    }
    const size: number = Math.sqrt(most);
    const unit: Float64Array = new Float64Array(6);
    for (let k: number = 0; k < 6; ++k) unit[k] = best[k]! / size;
    taken.push(unit);
  }
  const finalShares: readonly (readonly number[])[] =
    solvedShares ?? share(pose.moves, lever);
  const closed: readonly (readonly number[])[] = taken
    .slice(open)
    .map((row) => [row[0]!, row[1]!, row[2]!, row[3]!, row[4]!, row[5]!]);
  return {
    values,
    shares: finalShares.map((row) => weigh(row, lever)),
    closed: closed.map((row) => weigh(row, lever)),
    misses: closed.map((row) => dot(row, missed)),
  };
}

/** Immutable 6D canonical basis vectors for Gram-Schmidt orthogonal complement completion. */
const UNITS: readonly Float64Array[] = [
  Float64Array.of(1, 0, 0, 0, 0, 0),
  Float64Array.of(0, 1, 0, 0, 0, 0),
  Float64Array.of(0, 0, 1, 0, 0, 0),
  Float64Array.of(0, 0, 0, 1, 0, 0),
  Float64Array.of(0, 0, 0, 0, 1, 0),
  Float64Array.of(0, 0, 0, 0, 0, 1),
];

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
  const twist: number = size > 0 ? 2 * AutoMovieGeometryMath.atan2(along, turn[3]) : last;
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
