import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** What is known of one pair while the domain is walked. */
export interface IClearanceFinding {
  /** Proven least excess over all that is closed, metres. */
  least: number;
  /** Whether any part of the domain was closed or left open, and not dropped. */
  admitted: boolean;
  /** Whether nothing more is asked of the pair. */
  done: boolean;
  /** Whether no bound of the motion exists somewhere. */
  unbound: boolean;
  /** Excess of the deepest breach, or 0. */
  deepest: number;
  readonly spans: AutoMoviePhysicsClearanceProof.ISpan[];
}
