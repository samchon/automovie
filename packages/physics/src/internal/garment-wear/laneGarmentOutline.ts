import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";

/** The lane at a way along an outline. */
export function laneGarmentOutline(
  { cumulative }: IGarmentOutline,
  target: number,
): number {
  const total: number = cumulative[GARMENT_LANES]!;
  const way: number = target - total * Math.floor(target / total);
  let lane: number = 0;
  while (lane < GARMENT_LANES - 1 && cumulative[lane + 1]! <= way) ++lane;
  return lane +
    (way -
    cumulative[lane]!) / (cumulative[lane +
    1]! -
    cumulative[lane]!);
}
