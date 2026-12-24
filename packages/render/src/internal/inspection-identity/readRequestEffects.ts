import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { INSPECTION_EFFECTS } from "./INSPECTION_EFFECTS";

/**
 * What the operations a request asks for can change, combined, without the
 * pass. Zero means that the picture is the pass's own of the whole film frame.
 *
 * It is known before the scene is placed, while an applied inspection states
 * what it did change, which is never more.
 */
export function readRequestEffects(
  request: IAutoMovieInspectionRequest,
): number {
  function of<Key extends keyof IAutoMovieInspectionRequest>(key: Key): number {
    return INSPECTION_EFFECTS[key](request[key]);
  }
  return (
    Object.keys(INSPECTION_EFFECTS) as (keyof IAutoMovieInspectionRequest)[]
  ).reduce(
    (bits: number, key: keyof IAutoMovieInspectionRequest): number =>
      bits | of(key),
    0,
  );
}
