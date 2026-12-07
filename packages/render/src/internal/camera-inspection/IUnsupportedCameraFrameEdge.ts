export interface IUnsupportedCameraFrameEdge {
  /**
   * The surface cannot be checked: an unreadable drawable or an invalid
   * budget.
   */
  success: false;
  type: "unmeasured";
  /**
   * Why the check cannot run.
   */
  reason: string;
}
