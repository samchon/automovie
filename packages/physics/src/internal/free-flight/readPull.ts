import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { prepareArc } from "./prepareArc";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";
import { writeRoot } from "./writeRoot";

/**
 * Dimensionless step-floor share (`2^-4 = 1/16`, 4 binary halvings below
 * {@link PICTURE}) for spatially stiff forces. When reached while the
 * stiffness test still exceeds `STIFF * way`, `stiffError` is returned
 * alongside the step so callers report the accepted stiffness residual.
 */
const SHORTEST: number = 1 / 16;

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
 * @returns The step that was taken, which is shorter only where a force is stiff in the place.
 * @reference Hochbruck and Ostermann, Exponential integrators, Acta Numerica 19, 2010: the decay
 *   of a stiff loss in closed form.
 */
export function readPull(
  { body, mass, gravity, outside, sway }: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway">,
  state: Float64Array,
  start: number,
  most: number,
): IPull {
  if (!outside)
    return {
      length: most,
      pull: [gravity.x, gravity.y, gravity.z],
      twist: [0, 0, 0],
      stiffError: 0,
    };
  const force: Float64Array = new Float64Array(6);
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  function read(second: number, own: Float64Array): readonly [Triple, Triple] {
    const root: Float64Array = writeRoot(body, second, own, 1);
    outside!.read(second, root, force);
    const [x, y, z]: Triple = [
      root[0] - own[0],
      root[1] - own[1],
      root[2] - own[2],
    ];
    const [fx, fy, fz, mx, my, mz] = force;
    body.read(second, shape);
    writeAttitude(own[3], own[4], own[5], own[6], turn, 0);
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
  const floor: number = SHORTEST * PICTURE;
  for (let length: number = most;;) {
    const next: Float64Array = new Float64Array(STATE);
    const end: number = start + length;
    prepareArc({ state, start, end, pull, twist, sway }).read(end, next);
    // A force that jumps at the end belongs to what comes behind it.
    const [after, turned] = read(Math3.adjacentFloat64(end, false), next);
    const mean = joinReadings(pull, after, length);
    const way: number = size([
      next[0]! - state[0]!,
      next[1]! - state[1]!,
      next[2]! - state[2]!,
    ]);
    const residual: number = length * length * mean.rest;
    const withinStiff: boolean = residual <= STIFF * way;
    if (withinStiff || length <= floor)
      return {
        length,
        pull: mean.mean,
        twist: joinReadings(twist, turned, length).mean,
        stiffError: withinStiff ? 0 : residual,
      };
    // Residual scales at least as `length^2`; aim straight at the largest step meeting `STIFF * way`.
    const aimed: number = way > 0 && residual > 0
      ? 0.9 * length * Math.sqrt((STIFF * way) / residual)
      : length / 2;
    const shortened: number = aimed > 0 && aimed < length / 2
      ? aimed
      : length / 2;
    if (shortened < floor) {
      if (length / 2 < floor)
        return {
          length,
          pull: mean.mean,
          twist: joinReadings(twist, turned, length).mean,
          stiffError: residual,
        };
      length = floor;
    } else {
      length = shortened;
    }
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
    : (1 - Math3.exp(-decay)) / decay;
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
