import type { ILengthRates } from "./ILengthRates";
import type { IRates } from "./IRates";
import { multiplyRates } from "./multiplyRates";
import { pickRates } from "./pickRates";
import { powerRates } from "./powerRates";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";

/**
 * Bound the pull of a centre of size 1 along a way: `w / r³` outside of a ball around the end of the way, and `w / R³` in it.
 *
 * Both agree at the border of the ball. Where the way may pass it, one of them is taken, with its greatest difference from the
 * other one beyond the border as the rest.
 *
 * @param ball Metres of the radius `R`, 0 for none.
 * @param seconds Length of the time.
 */
export function centreRates(
  { vector, square, least, greatest }: ILengthRates,
  ball: number,
  seconds: number,
): IRates {
  const outside = (): IRates => multiplyRates(vector, powerRates(square, least * least, -3 / 2));
  if (least >= ball) return outside();
  const inside: IRates = scaleRates(vector, 1 / (ball * ball * ball));
  if (greatest <= ball) return inside;
  return pickRates(
    seconds,
    restRates(inside, greatest / (ball * ball * ball) - 1 / (greatest * greatest)),
    ...(least > 0 ? [restRates(outside(), 1 / (least * least) - least / (ball * ball * ball))] : []),
  );
}
