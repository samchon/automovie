/** One operator of a model to write. */
export interface ITfliteFixtureOperator {
  /** Number of a builtin operator or name of a custom one. */
  type: number | string;
  inputs: number[];
  outputs: number[];

  /** Options by field: a whole number, or `{ float }` or `{ byte }`. */
  options?: Record<number, number | { float: number } | { byte: number }>;

  /** Options of a custom operator. */
  custom?: number[];
}
