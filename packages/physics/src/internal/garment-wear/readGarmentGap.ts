import type { IGarmentObstacle } from "./IGarmentObstacle";

/**
 * Read how far from the body and the garments below a cloth starts, metres.
 *
 * It is what the widest clearance asks and one thickness more, so that nothing presses at the begin.
 */
export function readGarmentGap(
  obstacles: readonly Pick<IGarmentObstacle, "clearance">[],
  thickness: number,
): number {
  return obstacles.reduce(
    (most, { clearance }) => Math.max(most, clearance + thickness),
    thickness,
  );
}
