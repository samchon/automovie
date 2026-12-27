import type {
  AutoMovieRecoveryRefusalCode,
} from "./AutoMovieRecoveryRefusalCode";

/** One cause for which a chart, a feature piece or a named domain was not built. */
export interface IAutoMovieRecoveryRefusal {
  /** The cause, for a program to branch on. */
  code: AutoMovieRecoveryRefusalCode;

  /** The same cause as a sentence for a person. */
  reason: string;
}
