/** What one side of a row does to its body and reads of it. */
export interface IImpactShare {
  /** Number of the body, never that of the world. */
  readonly body: number;

  /** Speed of this side along the row before, signed as it enters the row. */
  readonly speed: number;

  /** Speed in the two sides' common translating frame, used for relative motion only. */
  readonly relative?: number;

  /**
   * Componentwise pre-cancellation magnitude bound (`Σ|turn_i spin_i| + Σ|way_i base_i|`) of the
   * dot-product terms that entered `speed`, in the same units as `speed`. Defaults to `|speed|` when omitted.
   */
  readonly scale?: number;

  /** Speed along the row for one unit of each unknown speed of the body. */
  readonly read: Float64Array;

  /** Change of each unknown speed by a unit push, or `null` when deferred or ignored. */
  readonly moved: Float64Array | null;

  /** Half-factor solve `z` for Delassus dot products `Σ z_a[k] z_b[k] / diag[k]`. */
  readonly half?: Float64Array | null;

  /** Unscaled pivot diagonal `M_kk D_k` paired with `half`. */
  readonly diag?: Float64Array | null;

  /** Whether a push along this row moves this body. Defaults to `moved !== null` when omitted. */
  readonly answers?: boolean;
}
