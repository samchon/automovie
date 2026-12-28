import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";

/**
 * Prove separation on a world axis when both link origins travel straight.
 *
 * An origin can also stand at the centre of a turn. The projections of a
 * corner in any attitude stay within the sum of its absolute coordinates
 * of the origin. Add its radius. Taking the greatest of each component
 * separately encloses the whole hull, at the cost of a looser bound.
 *
 * The two ends suffice for the signed difference of two affine paths.
 * Check the proposed excess and the distance that will be reported with
 * exact dyadic sums. Rounding a shortfall to zero would admit a breach.
 *
 * @returns Metres beyond the gap, or negative infinity without a proof.
 * @reference [Bullet](https://github.com/bulletphysics/bullet3/blob/master/src/BulletCollision/CollisionShapes/btCollisionShape.cpp)
 *   enclosing the sweep by translation and the reach about the rotation centre.
 */
export function boundAxisGap(
  pair: IClearancePair,
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  first: Float64Array,
  last: Float64Array,
  moves: Float64Array,
  rates: Float64Array,
): number {
  const { a, b, gap } = pair;
  if (pair.type !== "apart" || pair.common >= 0 || gap < 0 ||
    !a.hull?.length || !b.hull?.length || !straight(a.link) || !straight(b.link))
    return -Infinity;
  const left = extent(a);
  const right = extent(b);
  const reach = (left[3] + right[3]) +
    (left[0] + left[1] + left[2] + right[0] + right[1] + right[2]);
  for (let axis = 0; axis < 3; ++axis) {
    const i = 7 * a.link + axis;
    const j = 7 * b.link + axis;
    const sign = first[i]! < first[j]! ? -1 : 1;
    const before = sign * (first[i]! - first[j]!);
    const after = sign * (last[i]! - last[j]!);
    const extra = Math.min(before, after) - reach - gap;
    // Places far apart can overflow the difference, and then nothing is proven along this axis.
    const free: boolean = extra >= 0 && extra + gap < Infinity;
    if (!free) continue;
    const terms = [...left, ...right].map((value) => [-value]);
    const proves = (places: Float64Array): boolean => {
      const distance = [[sign * places[i]!], [-sign * places[j]!], ...terms];
      const exact = AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
      return (exact([...distance, [-gap], [-extra]]) ?? -1) >= 0 &&
        (gap === 0 || (exact([...distance, [-(gap + extra)]]) ?? -1) >= 0);
    };
    if (proves(first) && proves(last)) return extra;
  }
  return -Infinity;

  // A stationary child may carry the solids of its parent at the very
  // same origin. No turn farther up may carry that origin around a lever.
  function straight(link: number): boolean {
    let slides = false;
    let turns = false;
    for (let at = link; at >= 0; at = links[at]!.parent) {
      if (moves[3 * at] !== 0) {
        if (rates[4 * at + 1] !== 0) return false;
        slides = true;
      }
      if (moves[3 * at + 1] === 0) continue;
      if (moves[3 * at + 2] !== 0) return false;
      turns = true;
      for (let axis = 0; axis < 3; ++axis) {
        const origin = first[7 * link + axis]!;
        if (first[7 * at + axis] !== origin || last[7 * at + axis] !== origin ||
          last[7 * link + axis] !== origin) return false;
      }
    }
    return !turns || !slides;
  }

  function extent(part: IClearancePart): [number, number, number, number] {
    const own = part.solids[0];
    if (part.solids.length === 1 && own?.type === "convex" && own.solid.kind === "box") {
      const { halfExtents: { x: hx, y: hy, z: hz }, transform: { position, rotation } } = own.solid;
      if (hx >= 0 && hy >= 0 && hz >= 0) {
        if (rotation.x === 0 && rotation.y === 0 && rotation.z === 0) {
          const ex: number = Math.abs(position.x) + hx;
          const ey: number = Math.abs(position.y) + hy;
          const ez: number = Math.abs(position.z) + hz;
          return [
            position.x === 0 ? ex : ex + 4 * (Number.EPSILON * ex + Number.MIN_VALUE),
            position.y === 0 ? ey : ey + 4 * (Number.EPSILON * ey + Number.MIN_VALUE),
            position.z === 0 ? ez : ez + 4 * (Number.EPSILON * ez + Number.MIN_VALUE),
            0,
          ];
        }
        const u0 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: hx, y: 0, z: 0 });
        const u1 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: hy, z: 0 });
        const u2 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: hz });
        const ex: number = Math.abs(position.x) + Math.abs(u0.x) + Math.abs(u1.x) + Math.abs(u2.x);
        const ey: number = Math.abs(position.y) + Math.abs(u0.y) + Math.abs(u1.y) + Math.abs(u2.y);
        const ez: number = Math.abs(position.z) + Math.abs(u0.z) + Math.abs(u1.z) + Math.abs(u2.z);
        return [
          ex + 32 * (Number.EPSILON * ex + Number.MIN_VALUE),
          ey + 32 * (Number.EPSILON * ey + Number.MIN_VALUE),
          ez + 32 * (Number.EPSILON * ez + Number.MIN_VALUE),
          0,
        ];
      }
    }
    const hull = part.hull!;
    const size: [number, number, number, number] = [0, 0, 0, 0];
    for (let i = 0; i < hull.length; ++i)
      size[i % 4] = Math.max(size[i % 4]!, Math.abs(hull[i]!));
    return size;
  }
}
