import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";

/** Prepared clearance reader reusing staged solids, roundness, and call-local workspace across poses. */
export interface IClearanceReader {
  /** Read one validated pair at the given link poses without re-gathering solids or reallocating workspaces. */
  readonly readPair: (
    type: "apart" | "inside",
    a: number,
    b: number,
    gap: number,
    places: Float64Array,
    near?: number,
    exhausted?: (uncertainty: number) => void,
  ) => AutoMoviePhysicsClearanceReading.IReading;

  /** Read a dynamic batch of pairs against the prepared bodies, returning `null` for any invalid pair. */
  readonly readBatch: (
    pairs: readonly AutoMoviePhysicsClearanceReading.IProps["pairs"][number][],
    places: Float64Array,
    near?: number,
    exhausted?: (pairIndex: number, uncertainty: number) => void,
  ) => readonly (AutoMoviePhysicsClearanceReading.IReading | null)[];
}
