import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
} from "@automovie/interface";

import type { ILoaded } from "./ILoaded";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import { drawCallParts } from "./drawCallParts";
import { postDrawBytes } from "./postDrawBytes";

/**
 * Execute one draw call, stream its raw top-down RGBA bytes to the host's
 * loopback binary endpoint via `fetch`, and return metadata with an empty
 * `pixels` string so CDP carries no multi-megabyte Base64 payload.
 */
export async function drawCallToEndpoint(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
  endpoint: string,
  deep?: "srgb" | "pq" | "hlg",
): Promise<IAutoMovieDrawResult> {
  const parts: IReadDrawResultParts = await drawCallParts(loaded, call, deep);
  const sent: Promise<void> = postDrawBytes(endpoint, parts.rawPixels);
  loaded.packedBuffers.push(parts.rawPixels);
  await sent;
  return parts.metadata;
}
