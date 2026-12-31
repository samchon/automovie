import type {
  AutoMovieStagingFindingKind,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFinding } from "./IFinding";

/** What is wrong with an answer, gathered while it is found. The work goes on after each finding. */
export interface IFindingReport {
  /** The findings in the order in which they were told. */
  readonly findings: readonly IFinding[];

  /** Statements that a finding already names as not met. */
  readonly left: ReadonlySet<number>;

  /** The keys that were asked for by {@link once}. */
  readonly keys: ReadonlySet<string>;

  /**
   * Add a finding, unless one with the same reason is there.
   *
   * @param left Statements that are not met because of it, if any.
   */
  readonly tell: (
    kind: AutoMovieStagingFindingKind,
    value: number | readonly number[] | null,
    expected: string,
    reason: string,
    fix: string,
    left?: readonly number[],
    severity?: IFinding["severity"],
  ) => void;

  /** Take the value of an answer and add its findings. */
  readonly take: <Value, Fallback>(
    answer: IAutoMovieStagingResult<Value, Fallback>,
  ) => Value | Fallback;

  /** Whether a key was asked for by {@link once}, here or in what this report was opened from. */
  readonly knows: (key: string) => boolean;

  /**
   * Whether a key is asked for the first time. What happens in many steps is told by it for the first
   * of them, although each has its own numbers.
   */
  readonly once: (key: string) => boolean;

  /** Mark a statement as not met without duplicating an existing finding. */
  readonly leave: (statement: number) => void;

  /** Begin an empty one, for a trial whose findings may be dropped. */
  readonly open: () => IFindingReport;

  /** Add everything of another one. */
  readonly join: (other: IFindingReport) => void;
}
