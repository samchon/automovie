import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import { HELD } from "./HELD";
import type { IJointDrive } from "./IJointDrive";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseRelation } from "./ILooseRelation";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addMoves } from "./addMoves";
import { driveJoint } from "./driveJoint";
import { listBounds } from "./listBounds";
import { listTied } from "./listTied";
import { readDrive } from "./readDrive";
import { readGrips } from "./readGrips";
import { readHinge } from "./readHinge";
import { readPose } from "./readPose";
import { stiffenArm } from "./stiffenArm";

/**
 * Write what loose joints hold, and what their springs, dampings, frictions, bounds and couplings do.
 *
 * The two links of a joint are bodies of their own. The directions in which it does not let
 * them move are conditions with a pull each, and the others get the moments of its
 * coordinates. A bound pushes as a surface does. A coupling is a condition whose pull acts on each of
 * its coordinates by the slope, unless the rig says that it bears its follower.
 *
 * A drive draws a coordinate to its played motion as far as its strength reaches.
 *
 * A coordinate that is locked keeps its value as by a friction without a limit. Those of a joint that
 * came off keep theirs, and nothing pushes them.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param turns The coordinates one round before. They are read anew.
 * @param old Value that each coordinate would have if it came to rest at once.
 * @param reach Seconds that turn a way from `old` into a speed.
 * @param pulls The pulls. Those of the joints stand behind those of the holds, and those of the couplings
 *   behind these.
 * @param locked The coordinates that keep their value.
 * @param sides Where the strength of each drive was used up a round before, or in the step before.
 * @param solved Whether a round of this step was made before.
 */
export function writeJoints(
  one: ILooseCase,
  system: ILooseSystem,
  states: Float64Array,
  from: ILooseState,
  turns: Float64Array,
  old: Float64Array,
  reach: number,
  second: number,
  pulls: Float64Array,
  locked: ReadonlySet<number>,
  sides: Float64Array,
  solved: boolean,
): IJoints {
  const { joints, lengths, holds, poses, relations, drives } = one;
  const values: Float64Array = turns.slice();
  const grips: Float64Array = from.grips.slice();
  const coordinates: Map<number, ICoordinate> = new Map();
  const loads: Float64Array = new Float64Array(HELD * joints.length);
  let depth: number = 0;

  /** Let a pull act on some coordinates against the growth of their sum. */
  function press(
    terms: readonly ITerm[],
    pull: number,
    stiffness: number,
    condition: Parameters<typeof addMoves>[4],
    pushed: readonly ITerm[] = terms,
  ): void {
    function movesOf(all: readonly ITerm[]): Parameters<typeof addMoves>[1] {
      return all.flatMap(({ number, slope }) =>
        readGrips(coordinates.get(number)!.hinge.ends, coordinates.get(number)!.way).map(
          (move) => ({
            ...move,
            numbers: move.numbers.map((value) => value * slope),
          }),
        ),
      );
    }
    addMoves(
      system,
      movesOf(terms),
      pull,
      stiffness,
      condition,
      movesOf(pushed),
    );
    for (const { number, slope } of pushed) {
      const { hinge, way } = coordinates.get(number)!;
      carry(hinge, way, pull * slope);
    }
  }
  /** The child is pulled along the negative direction, so its carrier gets the positive one. */
  function carry(
    { load }: IHinge,
    way: readonly number[],
    pull: number,
  ): void {
    for (let axis: number = 0; axis < HELD; ++axis)
      load[axis] += pull * way[axis];
  }

  for (const [number, joint] of joints.entries()) {
    const { child, parent, first, freedoms, lever, off } = joint;
    if (off) continue;
    const { base, link, reading } = readHinge(
      one,
      joint,
      states,
      values,
      second,
      "left",
    );
    values.set(reading.values, first);
    const ends: readonly ILooseGrip[] = [[child, 1], [parent, -1]].flatMap(
      ([rigid, share]): ILooseGrip[] => (rigid < 0
        ? []
        : [
            {
              node: system.rigids[rigid],
              point: -1,
              share,
              arm: [
                link[0] - states[STATE * rigid],
                link[1] - states[STATE * rigid + 1],
                link[2] - states[STATE * rigid + 2],
              ],
            },
          ]),
    );
    const hinge: IHinge = {
      ends,
      load: loads.subarray(HELD * number, HELD * (number + 1)),
    };
    function turn(own: readonly number[]): readonly number[] {
      return [
        ...turnVector(base, { x: own[0], y: own[1], z: own[2] }, 1),
        ...turnVector(base, { x: own[3], y: own[4], z: own[5] }, 1),
      ];
    }

    const node: number = system.joints[number];
    const from6: number = lengths.length + HELD * (holds.length + number);
    for (let row: number = 0; row < HELD; ++row) {
      const pull: number = pulls[from6 + row];
      if (row < reading.closed.length) {
        const way: readonly number[] = turn(reading.closed[row]);
        addMoves(system, readGrips(ends, way), pull, 0, {
          node,
          row,
          miss: reading.misses[row],
          give: 0,
        });
        carry(hinge, way, pull);
        continue;
      }
      // What a freedom leaves over pulls nothing.
      system.right[system.elimination.starts[node] + row] -= pull;
      addBlock(
        system,
        node,
        node,
        Array.from({ length: HELD * HELD }, (_, k) => (k === (HELD + 1) * row
          ? 1
          : 0)),
        1,
      );
    }
    for (const { node: own, share, arm } of ends)
      if (arm)
        stiffenArm(
          system,
          own,
          arm,
          [0, 1, 2].map((axis) => -share * hinge.load[axis]),
        );
    for (const [k, freedom] of freedoms.entries())
      coordinates.set(first + k, { hinge, way: turn(reading.shares[k]), gives: freedom.turns ? from.give / (lever * lever) : from.give, reach: freedom.turns ? lever : 1 });
  }

  for (const { first, freedoms, off } of joints)
    for (const [k, freedom] of (off ? [] : freedoms).entries()) {
      const at: number = first + k;
      const { gives, reach: far } = coordinates.get(at)!;
      const value: number = values[at];
      let pull: number = freedom.stiffness * (value -
        freedom.rest) +
        (freedom.damping *
        (value -
        old[at])) / reach;
      let stiff: number = freedom.stiffness + freedom.damping / reach;
      const slid: number = value - from.grips[at];
      const most: number = locked.has(at)
        ? Infinity
        : freedom.friction * gives;
      if (most > 0 && Math.abs(slid) <= most) {
        pull += slid / gives;
        stiff += 1 / gives;
        if (most === Infinity) depth = Math.max(depth, Math.abs(slid) * far);
      } else {
        const side: number = slid > 0 ? 1 : -1;
        pull += side * freedom.friction;
        grips[at] = value - side * most;
      }
      press([{ number: at, slope: 1 }], pull, stiff, null);
    }
  const held: ReadonlySet<number> = new Set([...locked, ...poses.flatMap((pose, number) => listTied(pose, from.ties[number]))]);
  const limits: Float64Array = new Float64Array(sides.length);
  for (const drive of drives) {
    const { number } = drive;
    const asks: IJointDrive | null = readDrive(drive, second);
    if (!asks || held.has(number)) continue;
    const { pull, slope, side } = driveJoint(
      asks,
      values[number],
      (values[number] - old[number]) / reach,
      1 / reach,
      coordinates.get(number)!.gives,
      sides[number],
      solved,
    );
    limits[number] = side;
    press([{ number, slope: 1 }], pull, slope, null);
  }

  const poseNow: readonly Float64Array[] = poses.map((pose) =>
    readPose(pose, values, second),
  );
  const steps: readonly Float64Array[] = poses.map((pose, number) => {
    const before: Float64Array = readPose(pose, old, second);
    return poseNow[number].map(
      (value, coordinate) => value - before[coordinate],
    );
  });
  /** Write slopes in the units of a rig as shares of the loose coordinates, for one unit of another coordinate. */
  function termsOf(
    pose: number,
    unit: number,
    slopes: readonly ILooseRelation.ISlope[],
  ): readonly ITerm[] {
    const { numbers, units } = poses[pose];
    return slopes.flatMap(
      ({ coordinate, slope }) => (numbers[coordinate] < 0 || slope === 0
        ? []
        : [
            {
              number: numbers[coordinate],
              slope: (slope * unit) / units[coordinate],
            },
          ]),
    );
  }
  const behind: number = lengths.length + HELD * (holds.length + joints.length);
  for (const [number, { pose, bears, read }] of relations.entries()) {
    const { numbers, units } = poses[pose];
    const node: number = system.relations[number];
    const pull: number = pulls[behind + number];
    const { follower, value, slopes } = read(poseNow[pose], steps[pose]);
    const unit: number = units[follower];
    const terms: readonly ITerm[] = termsOf(pose, unit, [
      { coordinate: follower, slope: 1 },
      ...slopes.map(({ coordinate, slope }) => ({ coordinate, slope: -slope })),
    ]);
    if (terms.length === 0) {
      // Nothing that is moved here can change it.
      system.right[system.elimination.starts[node]] -= pull;
      addBlock(system, node, node, [1], 1);
      continue;
    }
    const { gives, reach: far } = coordinates.get(terms[0].number)!;
    press(
      terms,
      pull,
      0,
      {
        node,
        row: 0,
        miss: unit * (poseNow[pose][follower] - value),
        give: gives,
      },
      bears ? terms.filter((term) => term.number === numbers[follower]) : terms,
    );
    depth = Math.max(depth, gives * Math.abs(pull) * far);
  }
  for (const [number, pose] of poses.entries())
    for (
      const { coordinate, past, both, held: bears, slopes } of
      listBounds(pose, poseNow[number], steps[number], from.ties[number].rig)
    ) {
      if (!one.bounds && !both) continue;
      const unit: number = pose.units[coordinate];
      const { gives, reach: far } = coordinates.get(pose.numbers[coordinate])!;
      const terms: readonly ITerm[] = termsOf(number, unit, slopes);
      press(
        terms,
        (unit * past) / gives,
        1 / gives,
        null,
        bears === undefined
          ? terms
          : terms.filter((term) => term.number === pose.numbers[bears]),
      );
      depth = Math.max(depth, Math.abs(unit * past) * far);
    }
  return { turns: values, grips, sides: limits, loads, depth };
}

/** What the joints of a round did. */
interface IJoints {
  /** Radians or metres of each coordinate. */
  readonly turns: Float64Array;

  /** Where the friction of each coordinate holds from now on. */
  readonly grips: Float64Array;

  /** Where the strength of the drive of each coordinate is used up. */
  readonly sides: Float64Array;

  /** Force and moment on the carrier of each joint at the place of its child, six numbers, newtons and newton metres. */
  readonly loads: Float64Array;

  /** Greatest way past a bound, metres at the lever of its joint. */
  readonly depth: number;
}

/** A joint as it stands in this round. */
interface IHinge {
  /** The bodies on both of its sides, as far as they are moved here. */
  readonly ends: readonly ILooseGrip[];

  /** Force and moment on what carries it, six numbers. */
  readonly load: Float64Array;
}

/** One loose coordinate as it stands in this round. */
interface ICoordinate {
  readonly hinge: IHinge;

  /** How much of it is in a movement of the link, six numbers in world axes. */
  readonly way: readonly number[];

  /** By how much it gives way for each unit of a pull. */
  readonly gives: number;

  /** Metres that one unit of it stands for. */
  readonly reach: number;
}

/** A part of what a pull works on: a loose coordinate with its share. */
interface ITerm {
  readonly number: number;
  readonly slope: number;
}
