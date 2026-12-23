import type { AutoMovieRenderInspectionPath } from "../../scene/inspection/AutoMovieRenderInspectionPath";
import { unescapeInspectionText } from "./unescapeInspectionText";

/**
 * Read the one path a pattern names, or null when it matches by a name at any
 * depth or by a wildcard.
 *
 * `!hero` and `!hero/**` name `hero`. A pattern without `!` names a path when
 * it holds a `/` and no wildcard but an ending one, and always selects what is
 * beneath it too.
 */
export function readInspectionSelection(
  pattern: string,
): AutoMovieRenderInspectionPath.ISelection | null {
  const exact: boolean = pattern.startsWith("!");
  const text: string = exact ? pattern.slice(1) : pattern;
  const ended: boolean = text.endsWith("/**");
  const path: string = ended ? text.slice(0, -"/**".length) : text;
  if (
    !exact &&
    (path === "" || path.includes("*") || (!ended && !path.includes("/")))
  )
    return null;
  return {
    path: unescapeInspectionText(path),
    descendants: ended || !exact,
  };
}
