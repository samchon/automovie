import { prepareClearanceQuery } from "../internal/clearance/prepareClearanceQuery";
import type { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

/** Read the same ordered clearance pairs at several poses. */
export namespace AutoMoviePhysicsClearance {
  /** Geometry and pair order captured at preparation. */
  export type IProps = Pick<AutoMoviePhysicsClearanceReading.IProps, "bodies" | "pairs">;

  /** Pose triples and quaternions in link order, with an optional pruning distance in metres. */
  export type Reader = (
    places: Float64Array,
    near?: number,
  ) => ReturnType<typeof AutoMoviePhysicsClearanceReading.read>;

  /** Keep the geometry and pair definitions for this reader's lifetime. Each call gives independent witnesses and findings. */
  export function prepare(props: IProps): Reader {
    return prepareClearanceQuery(props);
  }
}
