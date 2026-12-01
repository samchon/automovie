import type { IHumanArmExcess } from "./IHumanArmExcess";
import { noteHumanArmExcess } from "./noteHumanArmExcess";

/*
 * Note an exact reading: its excess while the probe or corner lies outside
 * the shape, no bound otherwise.
 * Parameter into: The accumulator, or undefined where the reading keeps none.
 * Parameter at: The bucket.
 * Parameter short: The exact excess, millimetres.
 * Parameter gap: The probe's or corner's distance from the shape's surface,
 * metres, negative inside.
 */
export function noteHumanArmExcessExact(
  into: IHumanArmExcess | undefined,
  at: number,
  short: number,
  gap: number,
): void {
  noteHumanArmExcess(into, at, gap > 0 ? short : Infinity);
}
