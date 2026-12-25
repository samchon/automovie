/** What one case of a workload gave in one version. */
export interface IMotionRow {
  /** The `name` of the workload that ran. */
  readonly workload: string;

  /** The arguments the case ran with, by name. */
  readonly input: Readonly<Record<string, string>>;

  /** Which of the input's cases this is, when the input gives several. */
  readonly case?: string;

  /**
   * - `measured`: the version did the work, and the row holds its times.
   * - `refused`: the version read the input and refused it, with `errors`.
   * - `unsupported`: the version has no function for the work, with `reason`.
   */
  readonly outcome: "measured" | "refused" | "unsupported";

  /** Identity of everything the case was given. Absent only when unsupported. */
  readonly inputHash?: string;

  /** How often each work of the compiler's sessions was done up to this row, when it was asked for. */
  readonly work?: Readonly<Record<string, number>>;

  /** Times, counts and further hashes, each name ending in `Hash` being compared. */
  readonly [field: string]: unknown;
}
