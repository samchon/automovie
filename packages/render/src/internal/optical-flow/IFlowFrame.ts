import type * as THREE from "three";

import type { IFlowSurface } from "./IFlowSurface";
import type { IFlowTargets } from "./IFlowTargets";

/**
 * One placed second as forward flow reads it.
 *
 * `readFlowFrame` makes one and `measureForwardFlow` compares two.
 */
export interface IFlowFrame {
  /** Raster width in pixels. */
  readonly width: number;

  /** Raster height in pixels. */
  readonly height: number;

  /**
   * The shown cut entry and shot, as `entry:shot`, or null for a subject
   * without a cut. Two frames of different shots share no flow.
   */
  readonly shot: string | null;

  /** The camera the second is seen through. */
  readonly camera: THREE.Camera;

  /**
   * What a clip position is multiplied with to give the negative distance from
   * the camera: the third row of the inverse projection.
   */
  readonly away: THREE.Vector4;

  /**
   * The lowest clip `z / w` inside the camera's depth range: `-1` for
   * WebGL's convention, `0` for a reversed or WebGPU one.
   */
  readonly floor: -1 | 0;

  /** The meshes that were drawn. */
  readonly surfaces: readonly IFlowSurface[];

  /** The pictures of the second, valid until its state reads into them again. */
  readonly targets: IFlowTargets;
}
