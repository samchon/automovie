import type { IGarmentTube } from "./IGarmentTube";
import { GARMENT_LANES } from "./prepareGarmentTube";

/** The outline of a section, one corner per lane by `side` and `front`, and the way along it. */
export interface IGarmentOutline {
  readonly corners: readonly (readonly [number, number])[];
  readonly cumulative: Float64Array;
}

/** Take the outline of a section that is moved out from the body. */
export function outlineGarmentSection({ centre, radii }: Pick<IGarmentTube.IRow, "centre" | "radii">, offset: number): IGarmentOutline {
  const corners = Array.from(radii, (radius, lane): readonly [number, number] => {
    const angle: number = 2 * Math.PI * lane / GARMENT_LANES;
    return [centre[0] + (radius + offset) * Math.cos(angle), centre[1] + (radius + offset) * Math.sin(angle)];
  });
  const cumulative: Float64Array = new Float64Array(GARMENT_LANES + 1);
  for (let lane: number = 0; lane < GARMENT_LANES; ++lane) {
    const [p, q] = [corners[lane]!, corners[(lane + 1) % GARMENT_LANES]!];
    cumulative[lane + 1] = cumulative[lane]! + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  return { corners, cumulative };
}

/** Way along an outline up to a lane, which may lie before the first or beyond the last. */
export function runGarmentOutline({ cumulative }: IGarmentOutline, lane: number): number {
  const turn: number = Math.floor(lane / GARMENT_LANES);
  return turn * cumulative[GARMENT_LANES]! + cumulative[lane - turn * GARMENT_LANES]!;
}

/** The lane at a way along an outline. */
export function laneGarmentOutline({ cumulative }: IGarmentOutline, target: number): number {
  const total: number = cumulative[GARMENT_LANES]!;
  const way: number = target - total * Math.floor(target / total);
  let lane: number = 0;
  while (lane < GARMENT_LANES - 1 && cumulative[lane + 1]! <= way) ++lane;
  return lane + (way - cumulative[lane]!) / (cumulative[lane + 1]! - cumulative[lane]!);
}

/** The place at a lane of an outline. */
export function spotGarmentOutline({ corners }: IGarmentOutline, lane: number): readonly [number, number] {
  const from: number = Math.floor(lane) % GARMENT_LANES;
  const [p, q] = [corners[from]!, corners[(from + 1) % GARMENT_LANES]!];
  return [p[0] + lane % 1 * (q[0] - p[0]), p[1] + lane % 1 * (q[1] - p[1])];
}
