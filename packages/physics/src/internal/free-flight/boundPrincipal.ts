import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { readPrincipal } from "../loose-simulation/readPrincipal";
import { SPARE } from "./SPARE";

/**
 * Enclose all principal values of an inertia.
 *
 * The axes `V` and the values `D` that are read are only near to the true ones. By how much is measured: the values of
 * `V D Vᵀ` are off from `D` by at most `|D| |Vᵀ V - 1|`, and those of the inertia from them by at most the size of what is left of it
 * after `V D Vᵀ` is taken off.
 *
 * @param inertia xx, yy, zz, yz, zx, xy.
 * @reference Horn and Johnson, Matrix Analysis, theorems 4.3.1 (Weyl) and 4.5.9 (Ostrowski)
 */
export function boundPrincipal(inertia: ArrayLike<number>): { readonly least: number; readonly most: number } {
  const [xx, yy, zz, yz, zx, xy]: readonly number[] = [0, 1, 2, 3, 4, 5].map((k) => inertia[k]!);
  const whole: readonly number[] = [xx!, xy!, zx!, xy!, yy!, yz!, zx!, yz!, zz!];
  const { values, axes } = readPrincipal(whole);
  let size: number = 0;
  let missed: number = 0;
  let skew: number = 0;
  for (let row: number = 0; row < 3; ++row)
    for (let column: number = 0; column < 3; ++column) {
      const own: number = whole[3 * row + column]!;
      let joined: number = 0;
      let crossed: number = row === column ? -1 : 0;
      for (let k: number = 0; k < 3; ++k) {
        joined += axes[3 * row + k]! * values[k]! * axes[3 * column + k]!;
        crossed += axes[3 * k + row]! * axes[3 * k + column]!;
      }
      size = upperHypot3(size, own, 0);
      missed = upperHypot3(missed, own - joined, 0);
      skew = upperHypot3(skew, crossed, 0);
    }
  // Each of the nine sums rounds products of unit axes, so all of them together stay within three times the margin of one, and so
  // do those of the second product.
  const sizes: number = upperSum(size, Math.max(...values.map(Math.abs)));
  const room: number = upperSum(missed, upperProduct(upperSum(skew, 6 * SPARE), sizes));
  return {
    least: lowerSum(Math.min(...values), -room),
    most: upperSum(Math.max(...values), room),
  };
}
