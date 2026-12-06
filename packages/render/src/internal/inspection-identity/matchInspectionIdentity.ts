import { matchInspectionPath } from "./matchInspectionPath";

/**
 * Decide whether a path pattern selects an object by its inspection path or by
 * its identity path.
 *
 * The inspection path reads display names and the identity path reads the
 * stable ids those names replaced, as readInspectionIdentities gives it. Each
 * is matched whole by matchInspectionPath, so a pattern names an object one
 * way or the other, not a mixture of the two. Where no display name hides an
 * id the two paths are one, and the pattern keeps exactly the meaning the
 * inspection path alone gives it.
 */
export function matchInspectionIdentity(
  path: string,
  identity: string,
  pattern: string,
): boolean {
  return (
    matchInspectionPath(path, pattern) ||
    (identity !== path && matchInspectionPath(identity, pattern))
  );
}
