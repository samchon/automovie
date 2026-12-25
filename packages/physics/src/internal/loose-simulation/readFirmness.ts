import type { ILooseMatter } from "./ILooseMatter";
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
  { declared, count, mesh: { cells, parents } }: Pick<ILooseMatter, "declared" | "count" | "mesh">,
  distances: ArrayLike<number>,
): Float64Array {
  const stiff: Float64Array = new Float64Array(count);
  if (declared.type === "sheet")
    for (const [at, point] of cells.entries()) {
      const { bend, density } = readFabric(declared, parents[Math.floor(at / 3)]);
      stiff[point] = Math.max(stiff[point], bend / density);
    }
  else stiff.fill((declared.type === "cord" ? declared.bend : declared.stiffness) / declared.density);
  return stiff.map((value, point) => {
    const square: number = distances[point] * distances[point];
    return value / (declared.type === "volume" ? square : square * square);
  });
}
