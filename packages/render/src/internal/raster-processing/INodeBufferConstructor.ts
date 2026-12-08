/**
 * Subset of Node's global `Buffer` constructor used for native Base64 encoding
 * and decoding when running on Node.js without importing a Node built-in.
 */
export interface INodeBufferConstructor {
  /** Decode a Base64 string into a byte view. */
  from(text: string, encoding: "base64"): INodeBufferView;

  /** Wrap an existing `ArrayBuffer` slice as a `Buffer` view without copying. */
  from(
    buffer: ArrayBufferLike,
    byteOffset: number,
    length: number,
  ): INodeBufferView;
}

interface INodeBufferView extends Uint8Array {
  toString(encoding?: "base64"): string;
}
