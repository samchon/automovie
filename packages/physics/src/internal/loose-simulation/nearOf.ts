import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";

/**
 * Read how near the middles of two cords come where their surfaces touch, metres.
 *
 * Where something lies on a cord, its point keeps other things farther away than the cord alone does.
 *
 * @param a Number of a point, or of a piece behind all points, that meets a piece of the other cord.
 */
export function nearOf(
  { cords, masses, owners, radii }: Pick<ILooseCase, "cords" | "masses" | "owners" | "radii">,
  { near }: Pick<ILooseCross, "near">,
  a: number,
): number {
  return a < masses.length ? near + radii[a] - cords[owners[a]].radius : near;
}
