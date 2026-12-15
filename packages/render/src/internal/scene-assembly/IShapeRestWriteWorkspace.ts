import type * as THREE from "three";

import type { IShapeAttributeUploadState } from "./IShapeAttributeUploadState";

/**
 * Per-instance reusable upload-state workspace owned by `prepareApplyShape`
 * for `writeRestShapeGeometry` (#5154).
 */
export interface IShapeRestWriteWorkspace {
  /** Upload state per detached mutable `BufferAttribute` (strictly per-instance). */
  readonly attributeStates: Map<
    THREE.BufferAttribute,
    IShapeAttributeUploadState
  >;

  /** Whether the most recent `writeRestShapeGeometry` call modified any piece buffer. */
  lastChanged: boolean;
}
