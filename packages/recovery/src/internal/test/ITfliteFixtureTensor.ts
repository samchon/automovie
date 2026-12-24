/** One tensor of a model to write. */
export interface ITfliteFixtureTensor {
  shape: number[];

  /** Stored content; omit it for a tensor the graph computes. */
  data?: Float32Array | Int32Array | Uint16Array | Int8Array;
}
