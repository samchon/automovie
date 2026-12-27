import type { ILooseMatter } from "./ILooseMatter";
import { isLooseSheet } from "./isLooseSheet";
import { readFabric } from "./readFabric";

/**
 * Read how fast each point of a part would swing back into its shape without a weight, by its distance from what holds it.
 *
 * It is the size of the first swing of a beam that is held at one end: the bending of a cord or a sheet falls with the
 * fourth power of the length, and the shape of a volume that is as wide as it is long with the second.
 *
 * @param distances Metres of each point from what holds it.
 * @returns The square of a rate for each point, per second squared.
 */
export function readFirmness(
  matter: ILooseMatter,
  distances: ArrayLike<number>,
): Float64Array {
  const { declared, count, mesh: { cells, parents } } = matter;
  const stiff: Float64Array = new Float64Array(count);
  if (declared.type === "sheet") {
    const fabrics = isLooseSheet(matter) ? matter.fabrics : null;
    for (let cell: number = 0; cell < parents.length; ++cell) {
      const { bend, density } = fabrics?.[cell] ??
        readFabric(declared, parents[cell]);
      for (let at: number = 3 * cell; at < 3 * cell + 3; ++at) {
        const point = cells[at];
        stiff[point] = Math.max(stiff[point], bend / density);
      }
    }
  } else stiff.fill((declared.type === "cord" ? declared.bend : declared.stiffness) / declared.density);
  return stiff.map((value, point) => {
    const square: number = distances[point] * distances[point];
    return value / (declared.type === "volume" ? square : square * square);
  });
}
