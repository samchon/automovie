/**
 * Per-detached-attribute WebGL upload tracking used by `writeRestShapeGeometry`
 * to emit partial `BufferAttribute.addUpdateRange` spans only after initial
 * `gl.bufferData` upload and never while a full upload is already pending
 * (#5154).
 */
export interface IShapeAttributeUploadState {
  /** True once WebGL has completed at least one upload of this attribute. */
  uploaded: boolean;

  /** True while a full-buffer upload is pending before the next render. */
  fullPending: boolean;
}
