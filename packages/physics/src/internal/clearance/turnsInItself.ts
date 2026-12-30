import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";

const { binary64SumProductsSign } = AutoMovieGeometryBinary64Operations;

/**
 * Whether the turn of a link provably leaves the shape of a part where it is, because
 * both the centre and the symmetry direction of every solid lie exactly on the link's
 * turning line.
 *
 * Checks original unrounded centre and direction components independently with exact
 * dyadic 2x2 determinants (`binary64SumProductsSign`) and retains spin whenever a
 * frame transformation introduces rotational uncertainty.
 */
export function turnsInItself(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  link: number,
  { link: outer, axes }: Pick<IClearancePart, "link" | "axes" | "ball">,
  places: Float64Array,
  _scratch: Float64Array,
): boolean {
  if (axes === null) return false;
  const { line } = links[link]!;
  const atLink: number = 7 * link;
  const atOuter: number = 7 * outer;
  const sameRotation: boolean =
    link === outer ||
    (places[atOuter + 3] === places[atLink + 3] &&
      places[atOuter + 4] === places[atLink + 4] &&
      places[atOuter + 5] === places[atLink + 5] &&
      places[atOuter + 6] === places[atLink + 6]);
  if (!sameRotation) return false;
  const sameOrigin: boolean =
    link === outer ||
    (places[atOuter] === places[atLink] &&
      places[atOuter + 1] === places[atLink + 1] &&
      places[atOuter + 2] === places[atLink + 2]);
  if (sameOrigin) return turnsAboutLine(line, axes);
  // Distinct link origins with the same rotation only stay exact in link coordinates
  // when the shared rotation is identity (zero quaternion imaginary part).
  if (
    places[atLink + 3] !== 0 ||
    places[atLink + 4] !== 0 ||
    places[atLink + 5] !== 0
  )
    return false;
  const lx: number = places[atLink]!;
  const ly: number = places[atLink + 1]!;
  const lz: number = places[atLink + 2]!;
  const ox: number = places[atOuter]!;
  const oy: number = places[atOuter + 1]!;
  const oz: number = places[atOuter + 2]!;
  for (let at: number = 0; at < axes.length; at += 6) {
    const cx: number = axes[at]!;
    const cy: number = axes[at + 1]!;
    const cz: number = axes[at + 2]!;
    const dx: number = axes[at + 3]!;
    const dy: number = axes[at + 4]!;
    const dz: number = axes[at + 5]!;
    if (line === null) {
      if (dx !== 0 || dy !== 0 || dz !== 0) return false;
      if (
        binary64SumProductsSign([[ox], [-lx], [cx]]) !== 0 ||
        binary64SumProductsSign([[oy], [-ly], [cy]]) !== 0 ||
        binary64SumProductsSign([[oz], [-lz], [cz]]) !== 0
      )
        return false;
    } else {
      if (
        binary64SumProductsSign([
          [oy, line.z], [-ly, line.z], [cy, line.z],
          [-oz, line.y], [lz, line.y], [-cz, line.y],
        ]) !== 0 ||
        binary64SumProductsSign([
          [oz, line.x], [-lz, line.x], [cz, line.x],
          [-ox, line.z], [lx, line.z], [-cx, line.z],
        ]) !== 0 ||
        binary64SumProductsSign([
          [ox, line.y], [-lx, line.y], [cx, line.y],
          [-oy, line.x], [ly, line.x], [-cy, line.x],
        ]) !== 0
      )
        return false;
      if (
        (dx !== 0 || dy !== 0 || dz !== 0) &&
        !exactCollinear(dx, dy, dz, line.x, line.y, line.z)
      )
        return false;
    }
  }
  return true;
}

/** Whether the local symmetry axes all lie on the carrier's own line. */
export function turnsAboutLine(
  line: AutoMoviePhysicsClearancePreparing.ILink["line"],
  axes: Float64Array | null,
): boolean {
  if (axes === null) return false;
  for (let at: number = 0; at < axes.length; at += 6) {
    const cx: number = axes[at]!;
    const cy: number = axes[at + 1]!;
    const cz: number = axes[at + 2]!;
    const dx: number = axes[at + 3]!;
    const dy: number = axes[at + 4]!;
    const dz: number = axes[at + 5]!;
    if (line === null) {
      if (cx !== 0 || cy !== 0 || cz !== 0 || dx !== 0 || dy !== 0 || dz !== 0)
        return false;
    } else {
      if (!exactCollinear(cx, cy, cz, line.x, line.y, line.z)) return false;
      if (
        (dx !== 0 || dy !== 0 || dz !== 0) &&
        !exactCollinear(dx, dy, dz, line.x, line.y, line.z)
      )
        return false;
    }
  }
  return true;
}

function detZero(a: number, b: number, c: number, d: number): boolean {
  if ((a === 0 || b === 0) && (c === 0 || d === 0)) return true;
  return binary64SumProductsSign([[a, b], [-c, d]]) === 0;
}

function exactCollinear(
  vx: number,
  vy: number,
  vz: number,
  ax: number,
  ay: number,
  az: number,
): boolean {
  return (
    detZero(vy, az, vz, ay) &&
    detZero(vz, ax, vx, az) &&
    detZero(vx, ay, vy, ax)
  );
}
