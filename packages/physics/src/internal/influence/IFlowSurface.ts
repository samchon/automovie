/** The surface of a fluid and its carrier as a link meets them, in the axes of the link. */
export interface IFlowSurface {
  /** Unit normal, up. */
  readonly normal: readonly [number, number, number];

  /** Height of the origin of the link above it, metres. */
  readonly height: number;

  /** Speed of that origin against the carrier there, metres per second. */
  readonly speed: readonly [number, number, number];

  /** Turning of the link against the carrier, radians per second. */
  readonly turning: readonly [number, number, number];
}
