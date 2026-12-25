import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentSection } from "./IGarmentSection";

const hull2D = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * Cut a part of a wearer into sections square to its line.
 *
 * A level at which the part has no surface takes the section of the nearest that has one. Where no
 * level has any, the stated curve is the section.
 *
 * @param surfaces What lies there, each with its faces that belong to the part.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a limb as convex sections along its axis
 */
export function cutGarmentRing(
  ring: IGarmentRing,
  surfaces: readonly { places: readonly IAutoMovieVector3[]; faces: readonly number[] }[],
  levels: readonly number[],
): IGarmentSection[] {
  // A bent part meets the plane of a section elsewhere as well, so only what lies beside it counts.
  const near: Map<number, number>[] = surfaces.map(({ places, faces }) =>
    new Map([...new Set(faces)].map((i) => [i, ring.nearest(places[i]!, true).level])));
  const found: (IGarmentSection | null)[] = levels.map((level) => {
    const { origin, along, side, front } = ring.frame(level);
    const points: { x: number; y: number; z: number }[] = [];
    for (const [s, { places, faces }] of surfaces.entries()) {
      const height = (i: number): number => V.dot(V.subtract(places[i]!, origin), along);
      for (let k: number = 0; k < faces.length; ++k) {
        const [a, b] = [faces[k]!, faces[k % 3 === 2 ? k - 2 : k + 1]!];
        if (Math.abs(near[s]!.get(a)! - level) > ring.radius) continue;
        const [low, high] = [height(a), height(b)];
        if (low >= 0 === high >= 0) continue;
        const at: IAutoMovieVector3 = V.subtract(
          V.addScaled(places[a]!, V.subtract(places[b]!, places[a]!), low / (low - high)),
          origin,
        );
        points.push({ x: V.dot(at, side), y: 0, z: V.dot(at, front) });
      }
    }
    return outline(points);
  });
  if (found.every((section) => !section)) {
    const { origin, side, front } = ring.frame(0);
    const stated: IGarmentSection = outline(ring.points.map((point) => {
      const at: IAutoMovieVector3 = V.subtract(point, origin);
      return { x: V.dot(at, side), y: 0, z: V.dot(at, front) };
    })) ?? { centre: [0, 0], radii: new Float64Array(GARMENT_LANES).fill(ring.radius) };
    return levels.map(() => stated);
  }
  return found.map((section, i) => {
    for (let k: number = 1; !section; ++k) section = found[i + k] ?? found[i - k] ?? null;
    return section;
  });
}

function outline(points: readonly { x: number; y: number; z: number }[]): IGarmentSection | null {
  const hull = hull2D(points);
  if (hull.length < 3) return null;
  // A diagonal can add a collinear point to the section without changing its centre.
  const { x: u, y: v } = AutoMovieGeometryPlanarGeometry.outlineCentroid(
    hull.map(({ x, z }) => ({ x, y: z })),
  );
  return {
    centre: [u, v],
    radii: Float64Array.from({ length: GARMENT_LANES }, (_, lane) => {
      const angle: number = 2 * Math.PI * lane / GARMENT_LANES;
      const [x, z] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
      let radius: number = 0;
      for (const [i, a] of hull.entries()) {
        const b = hull[(i + 1) % hull.length]!;
        // The outline crosses the ray where it changes sides of it.
        const p: number = x * (a.z - v) - z * (a.x - u);
        const q: number = x * (b.z - v) - z * (b.x - u);
        if (p >= 0 === q >= 0) continue;
        const t: number = p / (p - q);
        radius = Math.max(radius, x * (a.x - u + t * (b.x - a.x)) + z * (a.z - v + t * (b.z - a.z)));
      }
      return radius;
    }),
  };
}
