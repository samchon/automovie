import type { IPieceMorphDeltaCache } from "./IPieceMorphDeltaCache";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";

/**
 * Per-instance reusable workspace owned by `prepareApplyShape` so steady-state
 * `writeShapeMorphDeltas` calls allocate zero maps or typed arrays (#5154).
 */
export interface IShapeMorphDeltaWorkspace {
  /** Pre-indexed target-to-CSR tables per detached piece. */
  readonly pieceCaches: Map<IPreparedShapePiece, IPieceMorphDeltaCache>;

  /** Reusable `-1`-initialized `sourceVertex -> 3 * slot` map per part. */
  readonly vertexSlotScratchByPart: Map<IPreparedShapePart, Int32Array>;

  /** Whether the most recent `writeShapeMorphDeltas` call modified any CSR entry. */
  lastChanged?: boolean;
}
