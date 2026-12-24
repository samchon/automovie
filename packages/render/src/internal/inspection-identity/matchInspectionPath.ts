import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";

/**
 * Decide whether a path pattern selects an object path.
 *
 * A path is the names from the scene down to an object, joined by `/`. A
 * pattern is read segment by segment: `*` stands for any run of characters
 * inside one name, and a segment that is exactly `**` stands for any number of
 * names, none included. Letter case counts.
 *
 * A pattern without `/` selects an object when any one name on its path
 * matches, so `head` finds the head wherever it sits in the hierarchy and takes
 * everything beneath it. A pattern with `/` is matched from the first name of
 * the path, and selects the object it reaches and everything beneath that
 * object.
 *
 * | Pattern      | Selects                                              |
 * | ------------ | ---------------------------------------------------- |
 * | `hero`       | Every object named `hero` and everything beneath one |
 * | `*arm*`      | Everything at or beneath a name containing `arm`     |
 * | `hero/torso` | `hero/torso` and everything beneath it               |
 * | `hero/*`     | Every object at or beneath a named child of `hero`   |
 * | `**`         | Every object, those with the empty path included     |
 * | `!hero`      | What sits at `hero` from the first name on, alone    |
 * | `!hero/**`   | The same and everything beneath it                   |
 *
 * A pattern that begins with `!` compares one path as text, so `*` is no
 * wildcard in it; `selectInspectionPath` writes it. A percent code stands for
 * its character, which `escapeInspectionName` writes for one with a meaning of
 * its own, such as `%2A` for the star of a name.
 *
 * An empty pattern throws, and so does a `%` that begins no code.
 */
export function matchInspectionPath(
  path: string,
  pattern: string,
): boolean {
  return prepareInspectionPathMatcher(pattern)(path);
}
