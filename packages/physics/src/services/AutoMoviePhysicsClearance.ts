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
   * separately, with one search per distinct index at this pose. Each occurrence
   * receives its own witness vectors and findings at its position in this request.
   * Omit the indices for all pairs.
   */
  export type Reader = (
    places: Float64Array,
    near?: number,
    selection?: readonly number[],
  ) => ReturnType<typeof AutoMoviePhysicsClearanceReading.read>;

  /**
   * Keep the prepared bodies and a copy of the pair definitions for this reader's lifetime.
   *
   * The bodies are shared and not copied, so their arrays must stay as they were prepared. Each
   * call gives independent witnesses and findings.
   */
  export function prepare(props: IProps): Reader {
    return prepareClearanceQuery(props);
  }
}
