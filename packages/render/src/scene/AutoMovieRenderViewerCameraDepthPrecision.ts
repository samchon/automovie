import type { IAutoMovieCamera } from "@automovie/interface";
import type * as THREE from "three";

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
    const logarithmic: boolean =
      props.renderer.capabilities.logarithmicDepthBuffer;
    const reversed: boolean = props.renderer.capabilities.reversedDepthBuffer;
    const projection: IAutoMovieRenderViewerCameraDepthPrecisionReport["projection"] =
      logarithmic
        ? reversed
          ? "logarithmic-reversed"
          : "logarithmic"
        : reversed
          ? "reversed"
          : "standard";
    const context: Pick<WebGLRenderingContext, "DEPTH_BITS" | "getParameter"> =
      props.renderer.getContext();
    // WebGL reports DEPTH_BITS as a number.
    const observedDepthBits: number | null = context.getParameter(
      context.DEPTH_BITS,
    );
    const base: IEvaluateViewerCameraDepthPrecisionBase = {
      camera: props.source.id,
      sourceNear: props.source.near,
      sourceFar: props.source.far,
      realizedNear: props.realized.near,
      realizedFar: props.realized.far,
      minimumDepthBits: props.source.depthPrecision.minimumDepthBits,
      observedDepthBits,
      projection,
    };
    if (
      props.source.near <= 0 ||
      props.source.far <= props.source.near ||
      props.source.depthPrecision.minimumDepthBits <= 0 ||
      // The quantized depth levels, 2^bits - 1, must stay an exact integer count.
      2 ** props.source.depthPrecision.minimumDepthBits - 1 >
        Number.MAX_SAFE_INTEGER ||
      props.source.depthPrecision.maximumStepMeters <= 0
    )
      return { ...base, status: "invalid-source", passed: false };
    if (
      props.realized.near !== props.source.near ||
      props.realized.far !== props.source.far
    )
      return { ...base, status: "projection-mismatch", passed: false };
    if (projection !== "standard")
      return { ...base, status: "nonstandard-projection", passed: false };
    if (observedDepthBits === null || observedDepthBits < 0)
      return { ...base, status: "invalid-capability", passed: false };
    if (observedDepthBits < props.source.depthPrecision.minimumDepthBits)
      return { ...base, status: "insufficient-capability", passed: false };
    return { ...base, status: "satisfied", passed: true };
  }

  /**
   * Enforce the declared fixed-point depth capability gate, returning a passing
   * report or throwing with the observed status, clips, projection and bit count.
   */
  export function assert(
    props: Parameters<typeof AutoMovieRenderViewerCameraDepthPrecision.evaluate>[0],
  ): IAutoMovieRenderViewerCameraDepthPrecisionReport {
    const report: IAutoMovieRenderViewerCameraDepthPrecisionReport =
      AutoMovieRenderViewerCameraDepthPrecision.evaluate(props);
    if (report.passed === false)
      throw new Error(
        `Camera depth precision refused "${report.camera}": ${report.status}; ` +
          `clip ${String(report.sourceNear)}..${String(report.sourceFar)}m became ` +
          `${String(report.realizedNear)}..${String(report.realizedFar)}m on ` +
          `${report.projection} depth with ${String(report.observedDepthBits)} bits ` +
          `(minimum ${String(report.minimumDepthBits)}).`,
      );
    return report;
  }
}

interface IEvaluateViewerCameraDepthPrecisionProps {
  /*
   * Viewer renderer whose currently bound draw framebuffer receives the shot.
   */
  renderer: IAutoMovieRenderDepthPrecisionRenderer;
  /*
   * Portable resolved camera declaration.
   */
  source: Pick<IAutoMovieCamera, "id" | "near" | "far" | "depthPrecision">;
  /*
   * Three camera built from that declaration.
   */
  realized: THREE.PerspectiveCamera;
}

interface IEvaluateViewerCameraDepthPrecisionBase {
  camera: string;
  sourceNear: number;
  sourceFar: number;
  realizedNear: number;
  realizedFar: number;
  minimumDepthBits: number;
  observedDepthBits: number | null;
  projection: "standard" | "logarithmic" | "reversed" | "logarithmic-reversed";
}
