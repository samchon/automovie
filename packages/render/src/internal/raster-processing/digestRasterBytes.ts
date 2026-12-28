import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";

/**
 * Compute the FIPS 180-4 SHA-256 digest of a byte sequence as `sha256:` plus
 * lowercase hexadecimal, using an injected host digest when supplied and
 * `AutoMovieGeometryPicture.digestAutoMovieBytes` otherwise.
 */
export function digestRasterBytes(
  bytes: Uint8Array,
  host?: Pick<IAutoMovieRenderRasterHost, "digestSha256">,
): string {
  if (host?.digestSha256 !== undefined)
    return `sha256:${host.digestSha256(bytes)}`;
  return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}
