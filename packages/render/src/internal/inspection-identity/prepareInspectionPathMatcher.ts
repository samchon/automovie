import { unescapeInspectionText } from "./unescapeInspectionText";

/** Compile the inspection path pattern once and apply it to the current path. */
export function prepareInspectionPathMatcher(
  pattern: string,
): (
  path: string,
) => boolean {
  if (pattern === "") throw new Error("An inspection pattern cannot be empty");
  if (pattern.startsWith("!")) return prepareExactMatcher(pattern.slice(1));
  const written: string[] = pattern.split("/");
  if (written.length === 1) {
    // Any one name on the path.
    const test: RegExp | null = compileSegment(pattern);
    return (path: string): boolean =>
      test === null ||
      (path !== "" &&
        path.split("/").some((name: string): boolean => test.test(name)));
  }

  // One test per segment; `**` is handled by the rolling 1D DP rows, not by a test.
  const segments: string[] = [...written, "**"];
  const segmentCount: number = segments.length;
  const tests: (RegExp | null)[] = segments.map(compileSegment);
  let nextRow: Uint8Array = new Uint8Array(segmentCount + 1);
  let currRow: Uint8Array = new Uint8Array(segmentCount + 1);
  return (path: string): boolean => {
    const names: string[] = path === "" ? [] : path.split("/");
    nextRow.fill(0);
    nextRow[segmentCount] = 1;
    for (let j: number = segmentCount - 1; j >= 0; --j)
      nextRow[j] = tests[j] === null ? nextRow[j + 1]! : 0;
    for (let i: number = names.length - 1; i >= 0; --i) {
      currRow[segmentCount] = 0;
      const name: string = names[i]!;
      for (let j: number = segmentCount - 1; j >= 0; --j) {
        const test: RegExp | null = tests[j]!;
        currRow[j] =
          test === null
            ? (currRow[j + 1]! | nextRow[j]!)
            : (nextRow[j + 1]!) !== 0 && test.test(name)
              ? 1
              : 0;
      }
      const swap: Uint8Array = nextRow;
      nextRow = currRow;
      currRow = swap;
    }
    return nextRow[0] === 1;
  };
}

/** The test of one name, or null for the `**` that stands for any number of them. */
function compileSegment(segment: string): RegExp | null {
  return segment === "**"
    ? null
    : new RegExp(
        `^${segment
          .split("*")
          .map((literal: string): string =>
            unescapeInspectionText(literal).replace(
              /[.*+?^${}()|[\]\\]/g,
              "\\$&",
            ),
          )
          .join(".*")}$`,
        "s",
      );
}

/** One path as written, with everything beneath it when `/**` ends it. */
function prepareExactMatcher(text: string): (path: string) => boolean {
  const descendants: boolean = text.endsWith("/**");
  const exact: string = unescapeInspectionText(
    descendants ? text.slice(0, -"/**".length) : text,
  );
  return (path: string): boolean =>
    path === exact ||
    (descendants && exact !== "" && path.startsWith(`${exact}/`));
}
