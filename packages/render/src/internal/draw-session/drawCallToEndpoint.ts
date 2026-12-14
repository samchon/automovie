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
  // Chromium 151's inspector_network_agent.cc (FormDataToString) sends
  // inline POST bytes over CDP too, but leaves Blob data out of the event.
  // The File API Blob constructor snapshots the view before we reuse it.
  let body: Blob;
  try {
    const pixels: Uint8Array = parts.rawPixels;
    body = new Blob([
      pixels.buffer instanceof ArrayBuffer
        ? new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
        : Uint8Array.from(pixels),
    ]);
  } finally {
    loaded.packedBuffers.push(parts.rawPixels);
  }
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
