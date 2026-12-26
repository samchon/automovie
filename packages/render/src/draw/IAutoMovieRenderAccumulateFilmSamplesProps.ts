import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "../scene/lighting/AutoMovieRenderFilmAlpha";
import type { AutoMovieRenderFilmResponseStage } from "../scene/lighting/AutoMovieRenderFilmResponseStage";
import type { IAutoMovieRenderFilmResponseRenderer } from "../scene/lighting/IAutoMovieRenderFilmResponseRenderer";

/** Inputs for accumulating the film samples of one frame. */
export interface IAutoMovieRenderAccumulateFilmSamplesProps {
  /** The stage that sums the samples. */
  stage: Pick<AutoMovieRenderFilmResponseStage, "accumulate">;
  /** The renderer. */
  renderer: IAutoMovieRenderFilmResponseRenderer;
  /** The scene drawn. */
  scene: THREE.Scene;
  /** The film optics at `seconds`, with `samples` set. */
  optics: IAutoMovieFilmOptics;
  /**
   * The frame's second, where the caller has placed the scene. The scene stands
   * there again after the last sample.
   */
  seconds: number;
  /** The film's frame rate. */
  fps: number;
  /**
   * The delivery camera's vertical field of view in degrees, or null for a
   * parallel camera, which has no aperture to sample.
   */
  fovY: number | null;
  /** Drawn raster width in pixels. */
  width: number;
  /** Drawn raster height in pixels. */
  height: number;
  /**
   * Place the scene at a second. It is not called for the second at which the
   * scene stands, so a draw leaves the scene as it was placed.
   */
  seek: (seconds: number) => Promise<void>;
  /** The drawing camera resolved at a second, after `seek` to it. */
  camera: (seconds: number) => THREE.Camera;
  /** A camera the lens samples are drawn through; overwritten each sample. */
  scratch: THREE.PerspectiveCamera;
  /** Alpha policy for a transparent clear; absent accumulates an opaque frame. */
  alpha?: AutoMovieRenderFilmAlpha;
  /** Wrap each sample's draw to measure its occlusion, when required. */
  around?: (
    sample: IAutoMovieRenderAccumulateFilmSamplesProps.IPreparedFilmSample,
    draw: () => void,
  ) => void;
}

/** The film sample the accumulation hands to `around`. */
export namespace IAutoMovieRenderAccumulateFilmSamplesProps {
  /** One film sample about to be drawn, as `around` receives it. */
  export interface IPreparedFilmSample {
    /**
     * The camera the sample is drawn through: `scratch` moved by the lens
     * offset, or the resolved camera unmoved.
     */
    camera: THREE.Camera;
    /** The sample's second, where the scene is placed for it. */
    seconds: number;
    /** The sample's zero-based place in drawing order. */
    index: number;
    /** Samples that the frame is the mean of. */
    count: number;
  }
}
