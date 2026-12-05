/**
 * Unavailable, with the coverage reason.
 */
export interface IUncoveredPlacedObligation {
  readonly success: false;
  readonly type: "unsupported" | "excluded";
  readonly reason: string;
}
