export interface INoCameraFrameEdge {
  /**
   * Every examined triangle beyond the near plane stays inside the four
   * side planes.
   */
  success: true;
  type: "clear";
  /**
   * Drawn triangles examined.
   */
  triangles: number;
}
