import type { ICandidateRecord } from "./ICandidateRecord";

/** One recorded step of a commissioned output's first-candidate record. */
export type ICandidateChange =
  | ICandidateChange.IOpen
  | ICandidateChange.IPresent
  | ICandidateChange.IRequest
  | ICandidateChange.IComplete;

/** The steps of a first-candidate record. */
export namespace ICandidateChange {
  /** Open the record at intake. */
  export interface IOpen {
    /** Discriminant. */
    type: "open";

    /** The commissioned deliverable. */
    commission: ICandidateRecord.Commission;

    /** The production's kind. */
    production: ICandidateRecord.Production;

    /** ISO 8601 UTC instant of intake. */
    at: string;
  }

  /** Record the first presented candidate. */
  export interface IPresent {
    /** Discriminant. */
    type: "present";

    /** The presented candidate. */
    candidate: ICandidateRecord.ICandidate;
  }

  /** Add one user request against the first candidate. */
  export interface IRequest {
    /** Discriminant. */
    type: "request";

    /** The user's request. */
    request: ICandidateRecord.IRequest;
  }

  /** End the user's review of the first candidate. */
  export interface IComplete {
    /** Discriminant. */
    type: "complete";

    /** ISO 8601 UTC instant at which the review ended. */
    at: string;
  }
}
