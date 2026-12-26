/** Where two surfaces first meet without a push. */
export interface ILooseArrival {
  /** Point on the first side in world metres. */
  readonly place: readonly number[];

  /** Unit direction from the first side to the second. */
  readonly normal: readonly number[];

  /** Metres per second of the first side against the second. */
  readonly approach: readonly number[];
}
