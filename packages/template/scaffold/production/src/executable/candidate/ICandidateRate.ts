import type { ICandidateRecord } from "./ICandidateRecord";

/**
 * First-candidate outcomes and the correction rate of one sample group.
 *
 * A group holds the records of one production kind and one commission, so an
 * independent benchmark never shares a rate with an assisted production and a
 * motion hint never shares one with a finished video.
 */
export interface ICandidateRate {
  /** The group's production kind. */
  production: ICandidateRecord.Production;

  /** The group's commissioned deliverable. */
  commission: ICandidateRecord.Commission;

  /** Number of records in the group. */
  records: number;

  /** Number of records with each derived outcome. */
  outcomes: Record<ICandidateRecord.Outcome, number>;

  /** Number of user requests of each class across the group. */
  requests: Record<ICandidateRecord.RequestType, number>;

  /**
   * Corrected first candidates over the decided ones: `corrected`, `revised`
   * and `accepted`. Null when the group has no decided candidate, because
   * pending and absent candidates carry no outcome.
   */
  correctionRate: number | null;

  /** Seconds from intake to presentation, summed over presented candidates. */
  elapsedSeconds: number;

  /** Recorded cost totals by unit over presented candidates. */
  cost: Record<string, number>;

  /** Number of presented candidates without a recorded cost. */
  unpricedCandidates: number;
}
