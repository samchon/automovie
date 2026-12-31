import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceSolid } from "./IClearanceSolid";

/** Prepared clearance reader reusing staged solids, roundness, and call-local workspace across poses. */
export interface IClearanceReader {
  /** Prepared local shapes shared by span readers. Unselected rows are null. */
  readonly solidsByLink?: readonly (readonly IClearanceSolid[] | null)[];

  /** Reuse the validation of a dynamic pair, checking pose coverage on every call. */
  readonly isValidPair: (
    type: "apart" | "inside",
    a: number,
    b: number,
    placesLength: number,
  ) => boolean;

  /** Read one validated pair at the given link poses without re-gathering solids or reallocating workspaces. */
  readonly readPair: (
    type: "apart" | "inside",
    a: number,
    b: number,
    gap: number,
    places: Float64Array,
    near?: number,
    exhausted?: (uncertainty: number) => void,
    /** Private output of a previous ball screen. Its vectors can be filled in place. */
    screened?: AutoMoviePhysicsClearanceReading.IReading,
  ) => AutoMoviePhysicsClearanceReading.IReading;

  /** Read a dynamic batch of pairs against the prepared bodies, returning `null` for any invalid pair. */
  readonly readBatch: (
    pairs: readonly AutoMoviePhysicsClearanceReading.IProps["pairs"][number][],
    places: Float64Array,
    near?: number,
    exhausted?: (pairIndex: number, uncertainty: number) => void,
  ) => readonly (AutoMoviePhysicsClearanceReading.IReading | null)[];
}
