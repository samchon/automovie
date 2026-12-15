import type { IAutoMovieCamera } from "@automovie/interface";
import type * as THREE from "three";

import type { IEvaluateViewerCameraDepthPrecisionProps } from "../../internal/camera-inspection/IEvaluateViewerCameraDepthPrecisionProps";
import { assertViewerCameraDepthPrecision } from "../../internal/camera-inspection/assertViewerCameraDepthPrecision";
import { evaluateViewerCameraDepthPrecision } from "../../internal/camera-inspection/evaluateViewerCameraDepthPrecision";
import type { IAutoMovieRenderDepthPrecisionRenderer } from "./IAutoMovieRenderDepthPrecisionRenderer";
import type { IAutoMovieRenderViewerCameraDepthPrecisionReport } from "./IAutoMovieRenderViewerCameraDepthPrecisionReport";

/** Public operations for the viewer camera's declared depth precision. */
export namespace AutoMovieRenderViewerCameraDepthPrecision {
  /** Inputs used to compare a declared camera with the viewer's realized camera. */
  export interface IProps {
    /** Renderer whose currently bound draw framebuffer receives the shot. */
    renderer: IAutoMovieRenderDepthPrecisionRenderer;
    /** Portable resolved camera declaration. */
    source: Pick<IAutoMovieCamera, "id" | "near" | "far" | "depthPrecision">;
    /** Three camera built from that declaration. */
    realized: THREE.PerspectiveCamera;
  }

  /**
   * Observe the bound draw framebuffer and compare its depth capability with a
   * resolved camera. The caller must install the declared standard projection
   * before evaluation. This checks camera clip properties and framebuffer depth
   * bits; it does not inspect matrix contents, shader writes or rendered error.
   */
  export function evaluate(
    props: IEvaluateViewerCameraDepthPrecisionProps,
  ): IAutoMovieRenderViewerCameraDepthPrecisionReport {
    return evaluateViewerCameraDepthPrecision(props);
  }

  /**
   * Enforce the declared fixed-point depth capability gate, returning a passing
   * report or throwing with the observed status, clips, projection and bit count.
   */
  export function assert(
    props: Parameters<typeof AutoMovieRenderViewerCameraDepthPrecision.evaluate>[0],
  ): IAutoMovieRenderViewerCameraDepthPrecisionReport {
    return assertViewerCameraDepthPrecision(props);
  }
}
