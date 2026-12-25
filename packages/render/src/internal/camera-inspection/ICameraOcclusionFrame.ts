import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import type * as THREE from "three";

import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";

/**
 * Shared per-frame GPU body-picture session lifted across multiple subject
 * occlusion audits and the frame's near-surface audit in `observeRequirements`.
 */
export interface ICameraOcclusionFrame {
  /** Active outline body-picture session owned by the caller. */
  readonly pictures: IBodyPictures;

  /** Pooled render targets and readback buffers owned by the caller. */
  readonly scratch: ICameraOcclusionScratch;

  /**
   * Scene semantic mask roots computed once for the frame, or `null` when the
   * scene has no semantic mask binding.
   */
  readonly roots: ReadonlyMap<THREE.Object3D, IAutoMovieSemanticMaskEntry> | null;

  /** Whether `scene.updateMatrixWorld()` and camera world placement are current. */
  readonly worldCurrent: boolean;

  /**
   * Optional pre-resolved visible meshes for the current subject target,
   * avoiding a redundant scene traversal.
   */
  subject?: ReadonlySet<THREE.Mesh>;

  /**
   * Shared whole-scene outline renders keyed by `${rasterWidth}x${rasterHeight}`.
   * Entries hold a pre-planned union window and lazily store the readback once.
   */
  readonly wholeCache?: Map<
    string,
    { readonly window: IBodyPictures.IWindow; pixels: Float32Array | null }
  >;
}
