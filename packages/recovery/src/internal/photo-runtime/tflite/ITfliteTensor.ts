/** One tensor of a TensorFlow Lite graph. */
export interface ITfliteTensor {
  /** Its lengths, channels last. */
  shape: number[];

  /** Its values when the file stores them, or null when the graph computes them. */
  values: Float32Array | Int32Array | null;
}
