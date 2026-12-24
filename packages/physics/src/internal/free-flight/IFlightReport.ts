import type { AutoMovieStagingFindingKind, IAutoMovieStagingResult } from "@automovie/interface";

import type { IFinding } from "../findings/IFinding";

/** What is wrong with a flight, gathered while it is found. The flight goes on after each finding. */
export interface IFlightReport {
  /** The findings in the order in which they were told. */
  readonly findings: readonly IFinding[];

  /** Statements that a finding already names as not met. */
  readonly left: ReadonlySet<number>;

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
  ) => void;

  /** Take the value of an answer and add its findings. */
  readonly take: <Value, Fallback>(answer: IAutoMovieStagingResult<Value, Fallback>) => Value | Fallback;

  /** Begin an empty one, for a trial whose findings may be dropped. */
  readonly open: () => IFlightReport;

  /** Add everything of another one. */
  readonly join: (other: IFlightReport) => void;
}
