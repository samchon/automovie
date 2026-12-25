import type {
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawFlowResult,
} from "@automovie/interface";

import { encodeDrawBase64 } from "../raster-processing/encodeDrawBase64";
import type { ILoaded } from "./ILoaded";
import { measureDrawFlow } from "./measureDrawFlow";
import { postDrawBytes } from "./postDrawBytes";

/**
 * Measure one forward flow on the loaded page and return it: as Base64 in the
 * result, or, given the host's loopback `endpoint`, as one binary `POST` of
 * its bytes with an empty `pixels`, as `drawCallToEndpoint` sends a picture.
 */
export async function sendDrawFlow(
  loaded: ILoaded,
  call: IAutoMovieDrawFlowCall,
  endpoint: string | undefined,
): Promise<IAutoMovieDrawFlowResult> {
  const bytes: Uint8Array = await measureDrawFlow(loaded, call);
  const { width, height }: IAutoMovieDrawFlowCall = call;
  if (endpoint === undefined)
    return { width, height, pixels: encodeDrawBase64(bytes) };
  await postDrawBytes(endpoint, bytes);
  return { width, height, pixels: "" };
}
