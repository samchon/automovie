import { decodeFontSources as decodeFontSourcesInternal } from "../internal/font-decoding/decodeFontSources";

/** Render-owned typography preparation. */
export namespace AutoMovieRenderTypography {
  /**
   * Decode fonts by source id before drawing the shot.
   *
   * Verify embedded SHA-256 digests with Web Crypto in a secure context.
   * Project assets require a host reader that verifies their ledger digest.
   * Refuse the entire list on the first source error and name its id.
   */
  export const decodeFontSources: typeof decodeFontSourcesInternal = decodeFontSourcesInternal;
}
