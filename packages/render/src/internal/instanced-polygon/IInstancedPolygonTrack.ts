/**
 * One individually performed actor's prepared display track, shared with #4775.
 *
 * `values` stores `frames * offsets.length * (order.length + 1) * 8` numbers.
 * Row `0..order.length - 1` hold each emitted part's model-space rigid frame
 * `[tx, ty, tz, 0, qx, qy, qz, qw]`, and row `order.length` holds the actor's
 * root transform `[tx, ty, tz, compression, qx, qy, qz, qw]`.
 *
 * Base index for frame `f`, sub-frame sample `s`, row `row`:
 * `((f * offsets.length + s) * (order.length + 1) + row) * 8`.
 * Instant for `(f, s)`: `(f + offsets[s]) / rate + start`.
 */
export interface IInstancedPolygonTrack {
  /** Frame rate in frames per second. */
  readonly rate: number;

  /** Film second of frame 0. */
  readonly start: number;

  /** Count of prepared frames in `values`. */
  readonly frames: number;

  /** Exact final film second when the last interval is shorter than `1 / rate`. */
  readonly duration?: number;

  /** Sub-frame sample offsets in frame units (`[0]` for one sample per frame). */
  readonly offsets: readonly number[];

  /** Emitted part/bone names in row order `0..P-1`. */
  readonly order: readonly string[];

  /** Packed display rows in row-major `(frame, sample, row, lane)` order. */
  readonly values: Float64Array | Float32Array;
}
