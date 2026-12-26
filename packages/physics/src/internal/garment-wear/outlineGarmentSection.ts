import { AutoMovieGeometryMath } from "@automovie/geometry";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";
import type { IGarmentSection } from "./IGarmentSection";

/** Take the outline of a section that is moved out from the body. */
export function outlineGarmentSection(
  { centre, radii }: IGarmentSection,
  offset: number,
): IGarmentOutline {
  const corners = Array.from(
    radii,
    (radius, lane): readonly [number, number] => {
      const angle: number = 2 * Math.PI * lane / GARMENT_LANES;
      return [
        centre[0] + (radius + offset) * AutoMovieGeometryMath.cos(angle),
        centre[1] + (radius + offset) * AutoMovieGeometryMath.sin(angle),
      ];
    },
  );
  const cumulative: Float64Array = new Float64Array(GARMENT_LANES + 1);
  for (let lane: number = 0; lane < GARMENT_LANES; ++lane) {
    const [p, q] = [corners[lane]!, corners[(lane + 1) % GARMENT_LANES]!];
    cumulative[lane +
      1] =
      cumulative[lane]! + AutoMovieGeometryMath.hypot(q[0] - p[0], q[1] - p[1]);
  }
  return { corners, cumulative };
}
