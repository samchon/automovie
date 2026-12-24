/** One figure's bound whole-body keypoints in the drawn frame's pixels. */
export interface IPoseLandmarks {
  /**
   * The toe keypoints in `POSE_WHOLEBODY_TOES` order; null where either toe
   * point is unbound or not in front of the camera.
   */
  readonly toes: readonly (IPoseLandmarks.IPixel | null)[];

  /** The face points the camera sees, in binding order. */
  readonly face: readonly IPoseLandmarks.IFacePoint[];
}

/** Companion types of the placed landmarks. */
export namespace IPoseLandmarks {
  /** A placed face point. */
  export interface IFacePoint {
    /** COCO-WholeBody index of the point. */
    readonly index: number;

    /** Its place in the picture. */
    readonly pixel: IPixel;
  }

  /** A position in pixels from the picture's top left corner. */
  export interface IPixel {
    /** Pixels from the left edge. */
    readonly x: number;

    /** Pixels from the top edge. */
    readonly y: number;
  }
}
