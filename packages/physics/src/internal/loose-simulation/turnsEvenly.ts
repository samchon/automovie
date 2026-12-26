import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { MOMENTA } from "./MOMENTA";

/** A free rotation keeps its axis only when its momentum is parallel to its spin. */
export function turnsEvenly(
  { rigids }: ILooseCase,
  state: ILooseState,
  start: number,
  end: number,
): boolean {
  return rigids.every(({ shape }, index) => {
    if (!shape.stands(start, end)) return false;
    const at: number = index * STATE + 10;
    const offset: number = index * MOMENTA;
    const [x, y, z] = state.rigids.subarray(at, at + 3);
    const [a, b, c] = state.momenta.subarray(offset, offset + 3);
    return y * c === z * b && z * a === x * c && x * b === y * a;
  });
}
