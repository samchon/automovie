/**
 * One lean's admission: its answer, the least miss of the arms it tried and
 * what it keeps for the next.
 */
export interface IAttempt<T, K> {
  found: T | undefined;
  miss: number | undefined;
  kept: K;
}
