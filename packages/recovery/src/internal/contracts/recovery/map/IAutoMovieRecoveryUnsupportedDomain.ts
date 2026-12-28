import type {
  AutoMovieRecoveryRefusalCode,
} from "../chart/AutoMovieRecoveryRefusalCode";

/** An omitted domain and its mandatory textual cause. */

export interface IAutoMovieRecoveryUnsupportedDomain {
  /** Identity of the omitted domain. */
  id: string;

  /**
   * Why the domain was omitted, for a program to branch on. An operation of
   * this package always writes it. Absent means that the caller supplied the
   * row without a code.
   */
  code?: AutoMovieRecoveryRefusalCode;

  /**
   * Nonempty original diagnostic cause.
   *
   * @minLength 1
   */
  reason: string;

  /** Optional producer record retained without assuming a shared payload shape. */
  detail?: unknown;
}
