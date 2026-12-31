import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";

/**
 * Ask of many paths whether one of the patterns selects them, by the inspection
 * path or by the identity path.
 *
 * The inspection path reads display names and the identity path reads the
 * stable ids those names replaced, as readInspectionIdentities gives it. Each
 * is matched whole by matchInspectionPath, so a pattern names an object one
 * way or the other, not a mixture of the two. Where no display name hides an
 * id the two paths are one, and the pattern keeps exactly the meaning the
 * inspection path alone gives it.
 *
 * Each pattern is read and compiled once, when a path first asks it, so one that
 * no path asks refuses nothing.
 */
export function prepareInspectionPatterns(
  patterns: readonly string[],
): (path: string, identity?: string) => boolean {
  const matchers: ((path: string) => boolean)[] = [];
  return (path: string, identity: string = path): boolean => {
    for (let at: number = 0; at < patterns.length; ++at) {
      let matches: ((path: string) => boolean) | undefined = matchers[at];
      if (matches === undefined) {
        matches = prepareInspectionPathMatcher(patterns[at]!);
        matchers[at] = matches;
      }
      if (matches(path) || (identity !== path && matches(identity))) return true;
    }
    return false;
  };
}
