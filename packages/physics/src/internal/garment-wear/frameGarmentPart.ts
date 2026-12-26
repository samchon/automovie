import type { IGarmentRing } from "./IGarmentRing";

/**
 * The frame of a part in which a piece or a held opening may be stated: from the beginning of its line,
 * with the directions of the section at its curve.
 *
 * The strips round the part are read by the same directions, so a piece that stands in this frame keeps its
 * own lengths along and across the part, however the part lies.
 */
export function frameGarmentPart(ring: IGarmentRing): IGarmentRing.IFrame {
  return { ...ring.frame(0), origin: ring.line[0]! };
}
