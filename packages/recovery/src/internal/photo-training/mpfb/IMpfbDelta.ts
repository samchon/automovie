/** Only vertices moved by this target occupy entries. */
export interface IMpfbDelta {
  offsets: Uint32Array;
  values: Float64Array;
}
