import type { IAutoMovieFont } from "@automovie/interface";

import { decodeFontSources as decodeFontSourcesInternal } from "../internal/font-decoding/decodeFontSources";
import type { IAutoMovieRenderTypographyDecodeFontSourcesProps } from "./IAutoMovieRenderTypographyDecodeFontSourcesProps";

/** Render-owned typography preparation. */
export namespace AutoMovieRenderTypography {
  /**
   * Decode fonts by source id before drawing the shot.
   *
   * Verify embedded SHA-256 digests with Web Crypto in a secure context.
   * Project assets require a host reader that verifies their ledger digest.
   * Refuse the entire list on the first source error and name its id.
   *
   * @param props The shot's font sources and optional project asset reader.
   * @returns A new map from source id to decoded font; each record shares
   *   nothing with the input or another record.
   * @throws {Error} A duplicate id, malformed base64, a digest mismatch, a
   *   missing reader, a failed read or a decoder refusal, each naming the
   *   source.
   */
  export function decodeFontSources(
    props: IAutoMovieRenderTypographyDecodeFontSourcesProps,
  ): Promise<Map<string, IAutoMovieFont>> {
    return decodeFontSourcesInternal(props);
  }
}
