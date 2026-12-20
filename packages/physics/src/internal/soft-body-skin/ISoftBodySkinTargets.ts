/** Positions and any demanded surface normals for one skin step. */
export interface ISoftBodySkinTargets {
  /**
   * Each skinned particle's position, in skin order, metres.
   */
  target: Float64Array<ArrayBufferLike>;

  /**
   * Unit normals for enabled back stops, indexed in skin order. A slot without
   * a normal is zero. The buffer is absent when no back stop needs a normal.
   */
  normal: Float64Array<ArrayBufferLike> | undefined;
}
