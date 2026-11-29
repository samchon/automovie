import type * as THREE from "three";

import { type IAutoMovieRenderInspectionDiagnosticOverlay } from "./IAutoMovieRenderInspectionDiagnosticOverlay";
import { createInspectionDiagnosticOverlay as createInspectionDiagnosticOverlayImplementation } from "./inspection/internal/createInspectionDiagnosticOverlay";
import { createInspectionDotsImplementation } from "./inspection/internal/createInspectionDotsImplementation";

/** Public operations for Auto Movie Render Inspection Overlay. */
export namespace AutoMovieRenderInspectionOverlay {
  /** Named input contract for creating inspection point marks. */
  /** Point stroke width and depth behavior. */
  export interface ICreateDotsOptions {
    /** Inspection stroke width in screen pixels. */
    stroke: number;
    /** Whether the points ignore depth. */
    xray: boolean;
  }
  /** Point buffers and their draw options. */
  export interface ICreateDotsProps {
    /** XYZ position buffer, one point per triple. */
    positions: Float32Array;
    /** Matching linear RGB colour buffer. */
    colors: Float32Array;
    /** Point stroke width and depth behavior. */
    options: ICreateDotsOptions;
  }
  /**
   * Create one screen-sized, unlit point per xyz vertex with its matching
   * colour. Position and colour buffers remain shared with the returned object
   * so the caller can update positions in place. Points are three stroke widths
   * across. Xray disables depth testing; otherwise the shader leads points
   * toward camera.
   *
   * @throws {Error} When buffer lengths differ or are not xyz triples.
   */
  export function createDots(props: ICreateDotsProps): THREE.Points {
    return createInspectionDotsImplementation(
      props.positions,
      props.colors,
      props.options,
    );
  }
  /**
   * Create a witness-cube overlay that review pictures share.
   *
   * Each picture draws a translucent red wire cube at every confirmed error's
   * measured point and an amber one at every possible error's, in world space,
   * through the existing stroke renderer. Findings with interval-only or
   * other-time evidence remain in the report for review at their own time.
   * While the number of cubes, their colours and the stroke stay the same, the
   * cubes are moved by rewriting their vertices in place; otherwise they are
   * built again and the previous ones released. The overlay is attached to the
   * scene only for the caller's render, including when it throws.
   *
   * @returns The overlay; dispose it when the pictures end.
   */
  export function createDiagnosticOverlay(): IAutoMovieRenderInspectionDiagnosticOverlay {
    return createInspectionDiagnosticOverlayImplementation();
  }

  /** Inspection stroke width and depth behavior. */
  export interface IStrokeOptions {
    /** Inspection stroke width in screen pixels. */
    stroke: number;
    /** Whether the strokes ignore depth. */
    xray: boolean;
  }
}
