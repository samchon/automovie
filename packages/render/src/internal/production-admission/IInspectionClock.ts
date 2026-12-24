import type { IInspectionWork } from "./IInspectionWork";

/** The time one inspection may take. */
export interface IInspectionClock {
  /** Whether earlier frames took so much that this one has no time at all. */
  readonly skipped: boolean;

  /** See `expired` of the placed-scene checks. */
  readonly expired: (
    next?: IInspectionWork,
  ) => boolean;

  /** End the inspection and remember what it took. */
  readonly finish: () => void;
}
