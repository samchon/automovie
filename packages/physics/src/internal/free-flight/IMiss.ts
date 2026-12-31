/** What a mean pull leaves of a speed over a part of a step. */
export interface IMiss {
  /** Greatest size at any second. */
  readonly most: number;

  /** Size at the end. */
  readonly last: number;

  /** Size of its integral. */
  readonly sum: number;
}
