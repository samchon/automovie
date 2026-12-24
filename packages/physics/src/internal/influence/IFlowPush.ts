import type { IAutoMovieRigFlow } from "@automovie/interface";

/** What pushes the elements of a solid. */
export interface IFlowPush {
  /** Kilograms per cubic metre. */
  readonly density: number;

  /** Pascal seconds. */
  readonly viscosity: number;

  /**
   * Coefficients of a face that meets the stream squarely, by the side from which it comes. Where none
   * is stated, that of the form of its solid counts.
   */
  readonly face: Pick<IAutoMovieRigFlow, "face" | "sides">;

  /** Coefficient of round solids, or `null` for that of a smooth sphere. */
  readonly round: number | null;

  /** Whether spin lifts it. */
  readonly spin: boolean;

  /** Turning of the link against the fluid, in its own axes, radians per second. */
  readonly turning: readonly [number, number, number];

  /** The surfaces that bound the fluid, and on which side of them it is. */
  readonly bounds: readonly (readonly [nx: number, ny: number, nz: number, height: number])[];
  readonly inside: boolean;

  /** Metres of depth over which a face that lies level comes into the fluid at least. */
  readonly width: number;

  /** Write the speed of a point of the link against the fluid, in the axes of the link. */
  readonly stream: (x: number, y: number, z: number, out: Float64Array) => void;
}
