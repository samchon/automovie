import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** What is known of one pair while the domain is walked. */
export interface IClearanceFinding {
  /** Proven least excess over all that is closed, metres. */
  least: number;
  /** Whether some pose of the domain is admitted, or it is not known that none is. */
  admitted: boolean;
  /** Whether nothing more is asked of the pair. */
  done: boolean;
  /** Whether no bound of the motion exists somewhere. */
  unbound: boolean;
  /** Why the pair could not be tested on a changing solid, or `null`. */
  fault: string | null;
  /** Excess of the deepest breach, or 0. */
  deepest: number;
  /** Deepest admitted reading retained if a later shape fails. */
  observed?: AutoMoviePhysicsClearanceProof.IWorst;
  readonly spans: AutoMoviePhysicsClearanceProof.ISpan[];
}
