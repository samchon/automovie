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
  const segments: string[] =
    written.length === 1 ? ["**", written[0]!, "**"] : [...written, "**"];

  // One test per segment; `**` is handled by the table, not by a test.
  const tests: (RegExp | null)[] = segments.map(
    (segment: string): RegExp | null =>
      segment === "**"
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
          ),
  );
  return (path: string): boolean => {
    const names: string[] = path === "" ? [] : path.split("/");
    // reach[i][j]: names from i on are matched by segments from j on.
    const reach: boolean[][] = Array.from(
      { length: names.length + 1 },
      (): boolean[] => new Array<boolean>(segments.length + 1).fill(false),
    );
    reach[names.length]![segments.length] = true;
    for (let i: number = names.length; i >= 0; i--)
      for (let j: number = segments.length - 1; j >= 0; j--) {
        const test: RegExp | null = tests[j]!;
        reach[i]![j] =
          test === null
            ? reach[i]![j + 1]! || (i < names.length && reach[i + 1]![j]!)
            : i < names.length && test.test(names[i]!) && reach[i + 1]![j + 1]!;
      }
    return reach[0]![0]!;
  };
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
