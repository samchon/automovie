/**
 * The byte-array Base64 method of the ECMAScript `Uint8Array.prototype.toBase64`
 * proposal, present on newer browser engines and absent on older hosts.
 */
export interface IByteArrayBase64 {
  /** Standard padded Base64 of every byte. */
  toBase64?(): string;
}
