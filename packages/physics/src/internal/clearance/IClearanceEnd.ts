import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** What was read of one pair at one place of the domain, less its gap. */
export interface IClearanceEnd {
  /** The excess is at least this, metres. `-Infinity` where the reading bounds nothing. */
  readonly near: number;
  /** And at most this. */
  readonly far: number;
  /** World unit direction from A to B. */
  readonly normal: Float64Array;
  /** The breach, or `null` when the pair keeps its gap less the slack or the place does not count. */
  readonly breach: AutoMoviePhysicsClearanceProof.IWorst | null;
}
