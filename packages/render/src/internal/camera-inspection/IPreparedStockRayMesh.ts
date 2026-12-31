import type { Box3, BufferAttribute, Matrix4, Mesh, Side, Sphere } from "three";

/** What the rays of one settled camera sample read of a stock mesh. */
export interface IPreparedStockRayMesh {
  readonly mesh: Mesh;
  readonly worldSphere: Sphere;
  readonly inverseMatrix: Matrix4;
  readonly boundingBox: Box3 | null;
  readonly position: BufferAttribute;
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number> | null;
  readonly start: number;
  readonly end: number;
  readonly side: Side;
  /**
   * Triangle-run boxes resolved lazily for this settled sample; `undefined`
   * means unread and `null` means a single run covered by `boundingBox`.
   */
  runs?: Float64Array | null;
  /** The hierarchy over `runs`, built with them; `null` where `runs` is. */
  hierarchy?: Float64Array | null;
}
