/**
 * Flat typed-array world-vertex cache shared across camera checks on one
 * settled mesh placement.
 */
export interface ICameraWorldVertexCache {
  readonly coords: Float64Array;
  readonly seen: Uint8Array;
}
