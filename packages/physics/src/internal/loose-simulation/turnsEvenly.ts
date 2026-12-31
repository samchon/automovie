import { AutoMovieGeometryMath } from "@automovie/geometry";

import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { MOMENTA } from "./MOMENTA";

/** Relative sine bound below which `omega x L` is binary64 rotation rounding rather than gyroscopic precession. */
const PARALLEL_SINE: number = 1e-12;

/** A free rotation keeps its axis only when its momentum is parallel to its spin. */
export function turnsEvenly(
  { rigids }: ILooseCase,
  state: ILooseState,
  start: number,
  end: number,
  nodes?: readonly number[],
): boolean {
  for (let index: number = 0; index < rigids.length; ++index) {
    if (nodes && nodes[index] < 0) continue;
    if (!rigids[index]!.shape.stands(start, end)) return false;
    const at: number = index * STATE + 10;
    const x: number = state.rigids[at]!;
    const y: number = state.rigids[at + 1]!;
    const z: number = state.rigids[at + 2]!;
    if (x === 0 && y === 0 && z === 0) continue;
    const offset: number = index * MOMENTA;
    const a: number = state.momenta[offset]!;
    const b: number = state.momenta[offset + 1]!;
    const c: number = state.momenta[offset + 2]!;
    if (a === 0 && b === 0 && c === 0) continue;
    const spin: number = AutoMovieGeometryMath.hypot(x, y, z);
    const momentum: number = AutoMovieGeometryMath.hypot(a, b, c);
    const ux: number = x / spin;
    const uy: number = y / spin;
    const uz: number = z / spin;
    const ua: number = a / momentum;
    const ub: number = b / momentum;
    const uc: number = c / momentum;
    const cx: number = uy * uc - uz * ub;
    const cy: number = uz * ua - ux * uc;
    const cz: number = ux * ub - uy * ua;
    // A length that overflowed tells no direction, so the turning is stepped.
    const isParallel: boolean = spin < Infinity && momentum < Infinity &&
      AutoMovieGeometryMath.hypot(cx, cy, cz) <= PARALLEL_SINE;
    if (!isParallel) return false;
  }
  return true;
}
