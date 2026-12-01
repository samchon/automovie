import type { IHumanArmExcess } from "./IHumanArmExcess";

/*
 * Note one bound on a pair's excess.
 * Parameter into: The accumulator, or undefined where the reading keeps none.
 * Parameter at: The bucket.
 * Parameter value: An upper bound on a pair's excess, millimetres.
 */
export function noteHumanArmExcess(
  into: IHumanArmExcess | undefined,
  at: number,
  value: number,
): void {
  if (into !== undefined && value > into.values[at]!) into.values[at] = value;
}
