export interface IMeasuredCameraFrameEdge {
  /**
   * Some drawn surface beyond the near plane lies outside a side plane.
   */
  success: true;
  type: "cut";
  /**
   * Drawn triangles examined.
   */
  triangles: number;
  /**
   * Whether a cut vertex lies on an opaque stock surface; false means the
   * cut part may be invisible anyway.
   */
  opaque: boolean;
  /**
   * Projected area inside the frame over the whole projected area, in [0,
   * 1]; absent when the surface projects to no area.
   */
  fraction?: number;
}
