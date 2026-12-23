/** Keeps solved poses of skins between pages. Each address holds one content for good. */
export interface IAutoMovieRenderSkinKeyStore {
  /**
   * The text of the threads' program, or a digest of it. It decides what they
   * solve, so a key that another program solved is not found.
   */
  readonly program: Promise<string>;

  /** Read what an address holds, null if nothing. */
  read(address: string): Promise<Uint8Array<ArrayBuffer> | null>;

  /** Keep bytes at an address of 64 hexadecimal digits. */
  write(address: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
}
