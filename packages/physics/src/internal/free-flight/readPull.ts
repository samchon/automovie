import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFlightCase } from "./IFlightCase";
import { PICTURE } from "./PICTURE";
import { SHORTEST } from "./SHORTEST";
import { STATE } from "./STATE";
import { prepareArc } from "./prepareArc";
import { solveInertia } from "./solveInertia";
import { turnBack } from "./turnBack";
import { turnInertia } from "./turnInertia";
import { withFlightScratch } from "./withFlightScratch";
import { writeRootInto } from "./writeRootInto";

/**
 * Dimensionless displacement-error threshold (`1/16 = 6.25%` of the step's
 * travel `way`) for accepting a trapezoidal external-force step. Invariant
 * under length, mass, and time unit rescaling.
 */
const STIFF: number = 1 / 16;

/**
 * Read the mean pull on a body and the mean change of its turning over one step.
 *
 * What acts is read at the begin, and at the end to which it would lead alone. The part of the change
 * that goes against the speed gained in between is a loss, as drag is. It is brought in as the
 * exponential decay that it causes, so that a leaf or a feather takes the speed of the air and never
 * swings beyond it. Of the rest the mean of both readings counts.
 *
 * @param most Longest step, seconds.
 * @param least Step below which none is shortened further, seconds. As long as `most`, that one is taken.
 * @returns The step that was taken, which is shorter only where a force is stiff in the place. What such a force
 *   still misses in the shortest step comes with it.
 * @reference Hochbruck and Ostermann, Exponential integrators, Acta Numerica 19, 2010: the decay
 *   of a stiff loss in closed form.
 */
export function readPull(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "work" | "fineness">,
  state: Float64Array,
  start: number,
  most: number,
  least: number = SHORTEST * PICTURE,
): IPull {
  const { gravity, outside, work } = given;
  work?.debit("operations");
  if (!outside)
    return {
      length: most,
      pull: [gravity.x, gravity.y, gravity.z],
      twist: [0, 0, 0],
      stiffError: 0,
    };
  return withFlightScratch(work, (allocate) => predict(given, state, start, most, least, allocate));
}

/** One force predictor, including shorter trials when the first step is too stiff. */
function predict(
  { body, mass, gravity, outside, sway, fineness = 1, work }: Parameters<typeof readPull>[0],
  state: Float64Array,
  start: number,
  most: number,
  least: number,
  allocate: (length: number) => Float64Array,
): IPull {
  work?.debit("attempts");
  const force = allocate(6);
  const shape = allocate(15);
  const turn = allocate(9);
  const root = allocate(STATE);
  function read(second: number, own: Float64Array): readonly [Triple, Triple] {
    writeRootInto(body, second, own, 1, shape, turn, root);
    outside!.read(second, root, force);
    const [x, y, z]: Triple = [
      root[0] - own[0],
      root[1] - own[1],
      root[2] - own[2],
    ];
    const [fx, fy, fz, mx, my, mz] = force;
    return [
      [gravity.x + fx / mass, gravity.y + fy / mass, gravity.z + fz / mass],
      solveInertia(turnInertia(shape, 6, turn), [
        mx + y * fz - z * fy,
        my + z * fx - x * fz,
        mz + x * fy - y * fx,
      ]),
    ];
  }

  const [pull, twist] = read(start, state);
  // A finer flight also shortens the steps that the stiffness limits. On a steady way the residual grows with their square.
  const admitted: number = STIFF * fineness * fineness;
  const next = allocate(STATE);
  for (let length: number = most;;) {
    const end: number = start + length;
    prepareArc({ state, start, end, pull, twist, sway }).read(end, next);
    // A force that jumps at the end belongs to what comes behind it.
    const [after, acting] = read(AutoMovieGeometryMath.adjacentFloat64(end, false), next);
    // An arc turns its change of the turning along with the sway, so what acts at the end is turned back to the begin.
    const turned: Triple = sway ? turnBack(sway, length, acting) : acting;
    const mean = joinReadings(pull, after, length);
    const way: number = size([
      next[0]! - state[0]!,
      next[1]! - state[1]!,
      next[2]! - state[2]!,
    ]);
    const residual: number = length * length * mean.rest;
    // Halving a step just above the floor would go below it. Try the
    // floor itself before reporting that no admitted length settled.
    if (residual <= admitted * way || length <= least)
      return {
        length,
        pull: mean.mean,
        twist: joinReadings(twist, turned, length).mean,
        stiffError: residual <= STIFF * way ? 0 : residual,
      };
    // Aim straight at the longest step that is admitted.
    const aimed: number = way > 0 && residual > 0
      ? 0.9 * length * Math.sqrt((admitted * way) / residual)
      : length / 2;
    const shortened: number = aimed > 0 && aimed < length / 2
      ? aimed
      : length / 2;
    length = Math.max(shortened, least);
    work?.debit("attempts");
    work?.debit("renewals");
  }
}

/** Join what acts at both ends of a step. */
function joinReadings(
  first: Triple,
  last: Triple,
  length: number,
): { readonly mean: Triple; readonly rest: number } {
  const gained: readonly number[] = first.map((one) => length * one);
  const square: number = gained.reduce((sum, one) => sum + one * one, 0);
  const along: number = last.reduce(
    (sum, one, axis) => sum + (one - first[axis]) * gained[axis],
    0,
  );
  const loss: number = square === 0 ? 0 : Math.max(0, -along / square);
  const decay: number = loss * length;
  const share: number = decay < SMALL
    ? 1 - decay / 2
    : (1 - AutoMovieGeometryMath.exp(-decay)) / decay;
  const rest: readonly number[] = last.map(
    (one, axis) => one - first[axis] + loss * gained[axis],
  );
  return {
    mean: first.map((one, axis) => share * one + rest[axis] / 2) as unknown as Triple,
    rest: size(rest),
  };
}

/** Decay below which the first two terms of its series are right to the rounding. */
const SMALL: number = 1 / 67_108_864;

function size(one: readonly number[]): number {
  return Math.sqrt(one.reduce((sum, value) => sum + value * value, 0));
}

type Triple = readonly [number, number, number];

/** What moves a body over one step. */
interface IPull {
  /** Seconds of the step. */
  readonly length: number;

  /** Metres per second squared. */
  readonly pull: Triple;

  /** Radians per second squared. */
  readonly twist: Triple;

  /** Unmet stiffness displacement error in metres when the step floor was hit, else 0. */
  readonly stiffError: number;
}
