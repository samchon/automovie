import type * as THREE from "three";

import type { IFullFrame } from "../raster-processing/IFullFrame";

/** What a renderer keeps from one panorama to the next. */
export interface IPanoramaFrame {
  /** The quad that copies a view onto its part of the sphere. */
  readonly full: IFullFrame<THREE.RawShaderMaterial>;

  /** The picture of one view, or null before the first. */
  face: IPanoramaFrame.IFace | null;
}
export namespace IPanoramaFrame {
  /** The target of one view and what it was made for. */
  export interface IFace {
    /** The target that a view is drawn into. */
    readonly target: THREE.WebGLRenderTarget;

    /** The target of the panorama, whose format the view takes; null for the canvas. */
    readonly prior: THREE.WebGLRenderTarget | null;

    /** Whether the values of neighbours may be mixed. */
    readonly smooth: boolean;
  }
}
