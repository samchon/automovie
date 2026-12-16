/** One pinned file of a detector graph. */
export interface IPhotoModelFile {
  /** File name inside the graph's folder. */
  name: string;

  /**
   * Exact length, bytes.
   *
   * @type uint32
   */
  bytes: number;

  /** SHA-256 digest in lowercase hexadecimal. */
  sha256: string;
}
