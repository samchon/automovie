import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { INodeCrypto } from "./INodeCrypto";
import { readNodeCrypto } from "./readNodeCrypto";

/**
 * Compute the FIPS 180-4 SHA-256 digest of a byte sequence as `sha256:` plus
 * lowercase hexadecimal, using OpenSSL via `node:crypto` on Node hosts and
 * falling back to `AutoMovieGeometryPicture.digestAutoMovieBytes` in browsers.
 */
export function digestRasterBytes(bytes: Uint8Array): string {
  const crypto: INodeCrypto | undefined = readNodeCrypto();
  if (crypto !== undefined)
    return `sha256:${crypto.createHash("sha256").update(bytes).digest("hex")}`;
  return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}
