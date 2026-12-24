/** By how much the material of one side of a pair gives way. */
export interface ILooseSide {
  /** Metres for each newton, 0 when it is firm, has a measured layer or does not tell. */
  readonly compliance: number;

  /** Metres that this gives at most, infinity when nobody tells. It is firm there. */
  readonly most: number;

  /** Seconds in which its compression runs out, or `null` when it does not tell. */
  readonly damping: number | null;
}
