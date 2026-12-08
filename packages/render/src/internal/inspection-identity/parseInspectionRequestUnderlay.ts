import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";

import { cornerUnderlay } from "./cornerUnderlay";
import { pinUnderlay } from "./pinUnderlay";

/**
 * The underlay a text spells, in either form: `name:x0,z0,x1,z1` or
 * `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, each with optional `@y=` and
 * `@opacity=`. A colon before the first `@` names the corner form.
 */
export function parseInspectionRequestUnderlay(
  text: string | null | undefined,
): IAutoMovieInspectionUnderlay | null {
  if (text === null || text === undefined) return null;
  const colon: number = text.indexOf(":");
  const at: number = text.indexOf("@");
  return colon >= 0 && (at < 0 || colon < at)
    ? cornerUnderlay(text, colon)
    : pinUnderlay(text);
}
