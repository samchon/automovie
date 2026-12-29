import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { centreDifference } from "./centreDifference";
import { turnDirection } from "./turnDirection";

/**
 * Whether the turn of a link provably leaves the shape of a part where it is, because
 * the own axes of all its solids lie exactly on the line about which the link turns.
 *
 * Uses relative link-origin subtraction so large common world translations cannot hide
 * an offset, and omits spin only on certified zero cross-product / zero offset rather
 * than a relative-radius tolerance.
 */
export function turnsInItself(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  link: number,
  { link: outer, axes }: Pick<IClearancePart, "link" | "axes" | "ball">,
  places: Float64Array,
  scratch: Float64Array,
): boolean {
  if (axes === null) return false;
  const { line } = links[link]!;
  const atLink: number = 7 * link;
  const atOuter: number = 7 * outer;
  const sameOrigin: boolean =
    link === outer ||
    (places[atOuter] === places[atLink] &&
      places[atOuter + 1] === places[atLink + 1] &&
      places[atOuter + 2] === places[atLink + 2]);
  const sameRotation: boolean =
    link === outer ||
    (places[atOuter + 3] === places[atLink + 3] &&
      places[atOuter + 4] === places[atLink + 4] &&
      places[atOuter + 5] === places[atLink + 5] &&
      places[atOuter + 6] === places[atLink + 6]);
  if (sameOrigin && sameRotation) {
    for (let at: number = 0; at < axes.length; at += 3) {
      const px: number = axes[at]!;
      const py: number = axes[at + 1]!;
      const pz: number = axes[at + 2]!;
      if (line === null) {
        if (px !== 0 || py !== 0 || pz !== 0) return false;
      } else {
        const cx: number = py * line.z - pz * line.y;
        const cy: number = pz * line.x - px * line.z;
        const cz: number = px * line.y - py * line.x;
        if (cx !== 0 || cy !== 0 || cz !== 0) return false;
      }
    }
    return true;
  }
  let ux: number = 0;
  let uy: number = 0;
  let uz: number = 0;
  if (line !== null) {
    turnDirection(places, atLink, 1, line.x, line.y, line.z, scratch);
    ux = scratch[0]!;
    uy = scratch[1]!;
    uz = scratch[2]!;
  }
  for (let at: number = 0; at < axes.length; at += 3) {
    turnDirection(places, atOuter, 1, axes[at]!, axes[at + 1]!, axes[at + 2]!, scratch);
    const dx: number = centreDifference(places[atLink]!, places[atOuter]!, 0, scratch[0]!);
    const dy: number = centreDifference(places[atLink + 1]!, places[atOuter + 1]!, 0, scratch[1]!);
    const dz: number = centreDifference(places[atLink + 2]!, places[atOuter + 2]!, 0, scratch[2]!);
    if (line === null) {
      if (dx !== 0 || dy !== 0 || dz !== 0) return false;
    } else {
      const cx: number = dy * uz - dz * uy;
      const cy: number = dz * ux - dx * uz;
      const cz: number = dx * uy - dy * ux;
      if (cx !== 0 || cy !== 0 || cz !== 0) return false;
    }
  }
  return true;
}
