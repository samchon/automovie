import type { IAutoMovieMotionHumanAuditTangle } from "@automovie/interface";

/** Deepest displayed penetration at one station, ordered from probe to solid. */
export interface IPartnerOverlap {
  time: number;
  depth: number;
  from: "partner" | "performer";
  pair: IAutoMovieMotionHumanAuditTangle.IPair;
}
