import type { IAutoMovieRecoveryChartFit } from "../contracts";

/**
 * The rows that one source triangle gives to one unit-chart rectangle, one entry
 * for each clipped child of positive area. They depend on the triangle, the
 * rectangle and the gradient length alone, so one caller can keep them while all
 * three stay.
 */
export type IRecoveryChartAreaPart = readonly IRecoveryChartAreaPart.IChild[];
export namespace IRecoveryChartAreaPart {
  export interface IChild {
    /** Physical area of the clipped child, mm^2. */
    readonly areaMm2: number;

    readonly rows: readonly IAutoMovieRecoveryChartFit.IInput["observations"][number][];
  }

  /** The parts of one source, by rectangle bounds and then by triangle. */
  export type Retained = Map<string, Map<number, IRecoveryChartAreaPart>>;
}
