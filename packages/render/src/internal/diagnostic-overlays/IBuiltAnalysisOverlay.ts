import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

/**
 * One anchor's built marks: the marks, their vertex buffers and the objects
 * drawing them.
 */
export interface IBuiltAnalysisOverlay {
  /**
   * The anchor, or null for world space.
   */
  anchor: THREE.Object3D | null;

  /**
   * The marks, in build order.
   */
  marks: IAutoMovieMark[];

  /**
   * Two xyz vertices per line segment, shared with the line geometry.
   */
  lines: Float32Array;

  /**
   * One xyz vertex per dot, shared with the points geometry.
   */
  dots: Float32Array;

  /**
   * The line object, absent when no mark draws a line.
   */
  strokes: LineSegments2 | null;

  /**
   * The points object, absent when no mark draws a dot.
   */
  points: THREE.Points | null;
}
