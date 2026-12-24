/** What one side of a row does to its body and reads of it. */
export interface IImpactShare {
  /** Number of the body, never that of the world. */
  readonly body: number;

  /** Speed of this side along the row before, signed as it enters the row. */
  readonly speed: number;

  /** Speed along the row for one unit of each unknown speed of the body. */
  readonly read: Float64Array;

  /** Change of each unknown speed by a unit push, or `null` when the side ignores it. */
  readonly moved: Float64Array | null;
}
