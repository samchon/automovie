import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * Read a number that two materials share: the row of the pair, else the mean of both.
 *
 * @returns The number, `null` when one side does not know it, or both numbers when the two
 *   materials state different rows about each other.
 */
export function readMaterialPair(
  a: IAutoMovieRigMaterial | null,
  b: IAutoMovieRigMaterial | null,
  field: "friction" | "restitution",
): number | null | readonly [number, number] {
  if (!a || !b) return null;
  const first: number | undefined = a.pairs?.find(
    (pair) => pair.with === b.id,
  )?.[field];
  const second: number | undefined = b.pairs?.find(
    (pair) => pair.with === a.id,
  )?.[field];
  if (first !== undefined && second !== undefined && first !== second)
    return [first, second];
  const stated: number | undefined = first ?? second;
  if (stated !== undefined) return stated;
  const [own, other]: [number | undefined, number | undefined] = [
    a[field],
    b[field],
  ];
  return own === undefined || other === undefined ? null : AutoMovieGeometryMath.midpoint(own, other);
}
