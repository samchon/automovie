/**
 * The failure that started a restoration or a retirement. It stays first
 * among the failures the cleanup collects, and its value keeps its identity.
 */
export interface IPrimaryFailure {
  /** The original thrown value. */
  error: unknown;
}
