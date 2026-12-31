import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { IShapeBound } from "./IShapeBound";
import { SPARE } from "./SPARE";
import { applyInertia } from "./applyInertia";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";
import { upperTotal } from "./upperTotal";

/**
 * Read by how much a wrench about the root changes the turning of a body, and what rounding leaves of that.
 *
 * What the solution misses of the moment is measured, so an inertia that is far thinner about one axis than about another
 * is no other case.
 *
 * @param state The body about its centre of mass.
 * @param root The same about its root.
 * @param acts Three numbers of a force and three of a moment, or those of a push.
 */
export function readSpin(
  body: IFlightBody,
  { least, most, light, centre: [reach] }: IShapeBound,
  second: number,
  state: Float64Array,
  root: Float64Array,
  acts: ArrayLike<number>,
): { readonly spin: readonly [number, number, number]; readonly blur: number } {
  const [fx, fy, fz, mx, my, mz]: readonly number[] = [0, 1, 2, 3, 4, 5].map((k) => acts[k]!);
  const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => root[axis]! - state[axis]!);
  const moment: readonly [number, number, number] = [
    mx! + y! * fz! - z! * fy!,
    my! + z! * fx! - x! * fz!,
    mz! + x! * fy! - y! * fx!,
  ];
  // What has no moment turns no body, also one without an inertia.
  const isCalm: boolean = moment.every((one) => one === 0) && least === 0;
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  body.read(second, shape);
  writeAttitude(state[3]!, state[4]!, state[5]!, state[6]!, turn, 0);
  const inertia: Float64Array = turnInertia(shape, 6, turn);
  const spin: readonly [number, number, number] = isCalm ? [0, 0, 0] : solveInertia(inertia, moment);
  const held: readonly number[] = applyInertia(inertia, spin);
  const missed: number = upperHypot3(held[0]! - moment[0], held[1]! - moment[1], held[2]! - moment[2]);
  // The lever is the difference of two places, which rounds by a share of both.
  const arm: number = upperTotal(reach, upperHypot3(state[0]!, state[1]!, state[2]!));
  const sizes: number = upperTotal(
    upperHypot3(mx!, my!, mz!),
    upperProduct(reach === 0 ? 0 : arm, upperHypot3(fx!, fy!, fz!)),
    upperProduct(most, upperHypot3(spin[0], spin[1], spin[2])),
  );
  return { spin, blur: upperProduct(light, upperTotal(missed, upperProduct(MARGIN, sizes))) };
}

/**
 * Relative margin of a turned inertia and of what it gives, dimensionless.
 *
 * Each number of a turned inertia sums nine products with two numbers of a rotation, each of which rounds a few times. That is off by
 * less than the margin of one bound times the sizes of nine numbers.
 */
const MARGIN: number = 9 * SPARE;
