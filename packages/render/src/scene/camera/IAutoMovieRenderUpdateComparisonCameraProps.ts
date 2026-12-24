import type * as THREE from "three";

/** Borrowed source and scratch state for matched comparison framing. */
export interface IAutoMovieRenderUpdateComparisonCameraProps {
  /**
   * Perspective camera whose frame and direction are matched, wherever it hangs
   * and however its lens is shifted.
   */
  perspective: THREE.PerspectiveCamera;
  /** Output orthographic camera without a parent; mutated to match the frame. */
  comparison: THREE.OrthographicCamera;
  /** The source camera's target in world coordinates, before the camera. */
  target: THREE.Vector3;
  /**
   * Positive separation from centre to each comparison view, in metres.
   *
   * @exclusiveMinimum 0
   */
  halfSeparation: number;
  /** Mutable screen-right offset scratch vector. */
  offset: THREE.Vector3;
}
