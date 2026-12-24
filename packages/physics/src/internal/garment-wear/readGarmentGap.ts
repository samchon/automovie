import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { GARMENT_ACTIVATION } from "./GARMENT_ACTIVATION";

/**
 * Read how far from the body and the garments below a cloth starts, metres.
 *
 * It is the `gap` that `checkShirt.js` of Humanoit settles at, or more where something keeps the cloth farther off.
 */
export function readGarmentGap(
  obstacles: readonly Pick<IGarmentObstacle, "clearance">[],
): number {
  return obstacles.reduce(
    (most, { clearance }) => Math.max(most, clearance + GARMENT_ACTIVATION),
    0.006,
  );
}
