import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
} from "@automovie/interface";

import type { ILoaded } from "./ILoaded";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import { drawCallParts } from "./drawCallParts";

/**
 * Execute one draw call, stream its raw top-down RGBA bytes to the host's
 * loopback binary endpoint via `fetch`, and return metadata with an empty
 * `pixels` string so CDP carries no multi-megabyte Base64 payload.
 */
export async function drawCallToEndpoint(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
  endpoint: string,
): Promise<IAutoMovieDrawResult> {
  const parts: IReadDrawResultParts = await drawCallParts(loaded, call);
  const body: Uint8Array<ArrayBuffer> =
    parts.rawPixels.buffer instanceof ArrayBuffer
      ? new Uint8Array(
          parts.rawPixels.buffer,
          parts.rawPixels.byteOffset,
          parts.rawPixels.byteLength,
        )
      : Uint8Array.from(parts.rawPixels);
  const response: Response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body,
  });
  if (!response.ok)
    throw new Error(
      `Binary frame transport POST to ${endpoint} failed with HTTP ${response.status}`,
    );
  return parts.metadata;
}
