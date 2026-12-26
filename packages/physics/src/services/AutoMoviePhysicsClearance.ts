import { prepareClearanceQuery } from "../internal/clearance/prepareClearanceQuery";
import type { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

/** Read the same ordered clearance pairs at several poses. */
export namespace AutoMoviePhysicsClearance {
  /** Geometry and pair order captured at preparation. */
  export type IProps = Pick<AutoMoviePhysicsClearanceReading.IProps, "bodies" | "pairs">;

  /**
   * Read at poses in link order, with an optional pruning distance in metres.
   *
   * Supply prepared pair indices to read just those pairs in that order. Repetitions count
   * separately, and findings name positions in this request. Omit the indices for all pairs.
   */
  export type Reader = (
    places: Float64Array,
    near?: number,
    selection?: readonly number[],
  ) => ReturnType<typeof AutoMoviePhysicsClearanceReading.read>;

  /** Keep the geometry and pair definitions for this reader's lifetime. Each call gives independent witnesses and findings. */
  export function prepare(props: IProps): Reader {
    return prepareClearanceQuery(props);
  }
}
