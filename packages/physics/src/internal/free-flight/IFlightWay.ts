import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** The movement of a body over a time as a function of the second. */
export interface IFlightWay {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Rising seconds inside at which its rates jump. */
  readonly knots: readonly number[];

  /** Longest time that one stored cubic may take, seconds. Infinity where only the turning bounds it. */
  readonly step: number;

  /** Write its state of thirteen numbers. */
  readonly read: (second: number, out: Float64Array, side?: "left" | "right") => void;

  /** Constant acceleration of a parabolic centre, absent for other paths. */
  readonly pull?: readonly [number, number, number] | undefined;

  /** Bound a ride up to the next carrier knot or quaternion subdivision. */
  readonly carry?: (from: number, to: number, reach: number) => {
    readonly end: number;
    readonly speed: number;
    readonly knot: boolean;
  };

  /** Extra metres per second beyond the endpoint bound for eased or precessing arcs. */
  readonly extraSpeed?: ((reach: number) => number) | undefined;

  /**
   * Bound how fast the centre of mass goes and the body turns between two seconds without a knot of the movement
   * between them. Absent, only the seconds that are read are known.
   */
  readonly pace?: (from: number, to: number) => AutoMoviePhysicsInfluencePreparing.IPace & {
    /** Difference between stated angular speed and the derivative of the rotation, radians per second. */
    readonly rateError?: number;
  };

  /** The centre is cubic between knots, even if its acceleration changes. */
  readonly cubicCentre?: boolean;

  /** Third derivative bound of the rotating offset after removing cubic translation. */
  readonly offsetJerk?: (from: number, to: number) => number;

  /** Fourth derivative bound of the unit carrier quaternion, per second to the fourth. */
  readonly attitudeFourth?: (from: number, to: number) => number;

  /**
   * Optional certified world-space AABB (`[minX, minY, minZ, maxX, maxY, maxZ]`) of a sphere of
   * radius `reach` centred on the moving body over `[from, to]`.
   */
  readonly bound?: (from: number, to: number, reach: number, out: Float64Array) => void;
}
