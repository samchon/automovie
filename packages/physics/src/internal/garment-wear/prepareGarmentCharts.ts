import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ILooseCharts } from "../loose-simulation/ILooseCharts";
import type { ILooseFacet } from "../loose-simulation/ILooseFacet";
import { layCharts } from "../loose-simulation/layCharts";

/**
 * Recover the flat pieces only if two features come within reach. A seam
 * can give a particle several places. Even coincident patterns on distinct
 * panels stay separate when their names are known.
 *
 * @param faces Particle triples.
 * @param count Number of particles.
 * @param flat Flat position by corner in the list of triples.
 * @param panel Panel name by corner, when supplied by the cut.
 */
export function prepareGarmentCharts(
  faces: ArrayLike<number>,
  count: number,
  flat: (corner: number) => IAutoMovieVector2,
  panel?: (corner: number) => string,
): () => ILooseCharts {
  let charts: ILooseCharts | undefined;
  return () => {
    if (charts) return charts;
    const parts = new Map<string, Pick<ILooseFacet, "points" | "corners">[]>();
    const corner = (i: number): AutoMovieVector3Tuple => {
      const { x, y } = flat(i);
      return [x, y, 0];
    };
    for (let i = 0; i < faces.length; i += 3) {
      const name = panel?.(i) ?? "";
      let facets = parts.get(name);
      if (!facets) parts.set(name, facets = []);
      facets.push({
        points: [faces[i]!, faces[i + 1]!, faces[i + 2]!],
        corners: [corner(i), corner(i + 1), corner(i + 2)],
      });
    }
    charts =
      layCharts(Array.from(parts.values(), (facets) => ({ first: 0, facets })), count);
    return charts;
  };
}
