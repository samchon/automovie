import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { HangHoldAnchor } from "../../suspension-exercise/HangHoldAnchor";

/**
 * Test whether two hold anchors name the same site or the same surface point.
 *
 * @param a One anchor.
 * @param b The other anchor.
 * @returns Whether both name the same site of the same entity, or the floor
 *   under the same point.
 */
export function sameHoldAnchor(a: HangHoldAnchor, b: HangHoldAnchor): boolean {
  if (a.type === "site")
    return b.type === "site" && a.entity === b.entity && a.site === b.site;
  return b.type === "surface" && AutoMovieEngineVector3.equals(a.under, b.under);
}
