import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { inspectIndexedSoftCloth } from "./inspectIndexedSoftCloth";

/** Validate the indexed rest mesh and read its shortest edge without solver arrays. */
export function shortestIndexedSoftClothRest(
  domain: IAutoMovieIndexedSoftCloth,
): number {
  return inspectIndexedSoftCloth(domain);
}
