/** How the bodies of a separation set move through an interval. */
export interface ISeparationMotion {
  /** Film seconds. */
  readonly from: number;
  readonly to: number;
  /**
   * Place every body at an instant: seven numbers a bone, the world place and
   * then the quaternion. The first bone of a body is its root. The arrays may
   * be reused by the next call.
   */
  place(time: number): readonly Float64Array[];
  /** Bound how far every body moves between two instants, one entry a body. */
  travel(from: number, to: number): readonly ISeparationMotion.ITravel[];
}

/** Companion types of {@link ISeparationMotion}. */
export namespace ISeparationMotion {
  export interface ITravel {
    /**
     * Two numbers a bone: the longest path of its origin in metres and its
     * greatest turn in radians, both seen from the root.
     */
    readonly bones: Float64Array;
    /** The root's longest path and greatest turn in the world. */
    readonly metres: number;
    readonly radians: number;
  }
}
