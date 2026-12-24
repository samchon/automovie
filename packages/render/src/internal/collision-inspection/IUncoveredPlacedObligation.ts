/**
 * Unavailable, with the stable name of the cause and the coverage reason.
 */
export interface IUncoveredPlacedObligation {
  readonly success: false;
  readonly type: "unsupported" | "excluded";
  readonly code: string;
  readonly reason: string;
}
