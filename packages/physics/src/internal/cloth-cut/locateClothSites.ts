import { AutoMovieGeometryPlanarIntersectionOperations as Planar } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

/** Remember where the sites of a cloth lie on its flat panels, to find them again once it is cut. */
export function locateClothSites(topology: IAutoMovieGarmentTopology): (
  cut: Omit<IAutoMovieGarmentTopology, "sites">,
  sites: readonly IAutoMovieGarmentTopology.ISite[],
) => IAutoMovieGarmentTopology.ISite[] {
  const cross = Planar.planarCross;
  const places: Map<string, { panel: string; point: IAutoMovieVector2; along: IAutoMovieVector2 }> = new Map();
  const { flat, indices, panels, particles } = topology;
  for (const site of topology.sites ?? []) {
    if (site.type === "mouth") continue;
    for (let i: number = 0; i < indices.length; i += 3) {
      const draw: readonly number[] = indices.slice(i, i + 3);
      if (!draw.every((corner, k) => particles[corner] === site.particles[k]))
        continue;
      const [a, b, c] = draw.map(
        (corner) => flat[corner]!,
      ) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
      const mix = (
        axis: "x" | "y",
        [u, v]: readonly [number, number],
      ): number =>
        u * (b[axis] - a[axis]) + v * (c[axis] - a[axis]);
      const [, second, third] = site.weights;
      places.set(site.id, {
        panel: panels[draw[0]!]!,
        point: {
          x: a.x + mix("x", [second, third]),
          y: a.y + mix("y", [second, third]),
        },
        along: { x: mix("x", site.along), y: mix("y", site.along) },
      });
      break;
    }
  }
  return (cut, sites) => sites.map((site) => {
    const place = places.get(site.id);
    if (site.type === "mouth" || !place) return site;
    const { point, along } = place;
    /** The face that holds the point deepest. */
    let best: { depth: number; draw: readonly number[]; weights: [number, number, number]; along: [number, number] } | null = null;
    for (let i: number = 0; i < cut.indices.length; i += 3) {
      const draw: readonly number[] = cut.indices.slice(i, i + 3);
      if (cut.panels[draw[0]!] !== place.panel) continue;
      const [a, b, c] = draw.map((corner) => cut.flat[corner]!) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
      const whole: number = cross(a, b, c);
      const weights: [number, number, number] =
        [cross(b, c, point) / whole, cross(c, a, point) / whole, cross(a, b, point) / whole];
      const depth: number = Math.min(...weights);
      if (best && depth <= best.depth) continue;
      const tip: IAutoMovieVector2 = { x: a.x + along.x, y: a.y + along.y };
      best = { depth, draw, weights, along: [cross(a, tip, c) / whole, cross(a, b, tip) / whole] };
    }
    return { ...site, particles: best!.draw.map((corner) => cut.particles[corner]!) as [number, number, number],
      weights: best!.weights, along: best!.along };
  });
}
