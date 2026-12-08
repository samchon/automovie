export interface IDeferredCameraFrameEdge {
  /**
   * The drawn triangles exceed the caller's budget; a larger budget
   * completes the check.
   */
  success: false;
  type: "over-budget";
  /**
   * How far the budget fell short.
   */
  reason: string;
}
