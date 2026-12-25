/** One detector file or a rolling model validated against its reader. */
export interface IPhotoModelSource {
  /** Folder under the models root, with `/` separators; empty for the root. */
  folder: string;

  /** Only immutable files can reuse a local copy. */
  file: { name: string; bytes: number; sha256: string; validate?(
    bytes: ArrayBuffer,
  ): Promise<void>
  }
    | { name: string; validate(bytes: ArrayBuffer): Promise<void> };

  /** The download address or the trainer that produced a packaged model. */
  url: string;

  /** Read a packaged model without consulting a mutable network location. */
  read?: () => ArrayBuffer;
}
