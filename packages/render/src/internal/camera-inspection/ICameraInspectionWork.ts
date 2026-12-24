/** The next check of one required subject, or of the frame, named before it starts. */
export interface ICameraInspectionWork {
  /**
   * Rays to a subject, its surface at the planes of the frame, or the surfaces
   * close to the camera.
   */
  readonly kind: "camera-rays" | "camera-planes" | "camera-surfaces";

  /** How many such checks. */
  readonly count: number;
}
