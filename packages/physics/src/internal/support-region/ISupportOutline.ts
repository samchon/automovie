import type { ISupportRegionCorner } from "./ISupportRegionCorner";
import type { ISupportRegionEdge } from "./ISupportRegionEdge";

/** The boundary of a support region, in the same order and frame as its full proof. */
export interface ISupportOutline {
  readonly success: true;

  /** Half-planes in counter-clockwise order. No edges means the whole plane. */
  readonly edges: readonly Pick<ISupportRegionEdge, "normal" | "offset">[];

  /** Corners at the mean contact height, in metres. An open plane has none. */
  readonly corners: readonly Pick<ISupportRegionCorner, "point">[];
}
