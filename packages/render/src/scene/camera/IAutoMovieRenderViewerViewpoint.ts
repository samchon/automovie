/**
 * Named inspection direction: azimuth from +Z toward +X, elevation above the
 * world horizontal, roll about the line of sight and a margin.
 */
export interface IAutoMovieRenderViewerViewpoint {
  /**
   * Deterministic identity of this viewpoint within its plan.
   *
   * Derived from the angles, so the same plan yields the same identities and a
   * coverage record can say which of them were actually rendered.
   */
  id: string;

  /**
   * Compass angle around the subject's world-up axis, in degrees, measured from
   * `+Z` toward `+X`.
   */
  azimuthDeg: number;

  /** Angle above the subject's horizontal plane, in degrees. */
  elevationDeg: number;

  /**
   * Margin around the subject, above zero: what its picture is multiplied by
   * before it is fitted. One lets the box's outermost corner touch the picture's
   * edge, and a smaller value crops it.
   */
  distanceFactor: number;

  /**
   * How far the camera turns counter-clockwise about its line of sight, as seen
   * from behind it, degrees. Absent keeps it level, for a subject with an
   * upright side.
   */
  rollDeg?: number;
}
