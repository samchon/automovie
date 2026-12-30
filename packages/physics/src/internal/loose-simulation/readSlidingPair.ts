import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * Read the friction of two materials that slide on each other: the row of the pair, else the mean.
 *
 * A row or a material without that number gives its friction at rest. What only one side knows
 * counts for both.
 *
 * @returns The number, `null` when no side knows any, or both numbers when the two materials state
 *   different ones about each other.
 */
export function readSlidingPair(
  a: IAutoMovieRigMaterial | null,
  b: IAutoMovieRigMaterial | null,
): number | null | readonly [number, number] {
  const [near, far]: readonly (IAutoMovieRigMaterial.IPair | undefined)[] = [
    a?.pairs?.find((pair) => pair.with === b?.id),
    b?.pairs?.find((pair) => pair.with === a?.id),
  ];
  if (
    near?.sliding !== undefined &&
    far?.sliding !== undefined &&
    near.sliding !== far.sliding
  )
    return [near.sliding, far.sliding];
  const stated: number | undefined = near?.sliding ??
    far?.sliding ??
    near?.friction ??
    far?.friction;
  if (stated !== undefined) return stated;
  const [own, other]: readonly (number | undefined)[] = [
    a?.sliding ?? a?.friction,
    b?.sliding ?? b?.friction,
  ];
  return own === undefined || other === undefined
    ? (own ?? other ?? null)
    : AutoMovieGeometryMath.midpoint(own, other);
}
