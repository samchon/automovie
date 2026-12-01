import type { IPackageSourceViolation } from "./IPackageSourceViolation";

/**
 * Fails when a structural rule has any violation. The error gives the count,
 * then the counts by package and by its top folder under `src/`, then each
 * violation as `packages/<name>/src/<path>:<line> <detail>` in path order.
 *
 * @param rule The rule's statement, which opens the error.
 * @param violations Every violation of the rule.
 */
export function expectNoPackageViolations(
  rule: string,
  violations: IPackageSourceViolation[],
): void {
  if (violations.length === 0) return;
  const lines: [string, number, string][] = violations.map(
    (violation: IPackageSourceViolation): [string, number, string] => [
      `packages/${violation.file.package}/src/${violation.file.path}`,
      violation.file.source.getLineAndCharacterOfPosition(
        violation.node.getStart(violation.file.source),
      ).line + 1,
      violation.detail,
    ],
  );
  lines.sort(
    (a: [string, number, string], b: [string, number, string]): number =>
      a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1],
  );
  const counts: Map<string, Map<string, number>> = new Map();
  for (const violation of violations) {
    const folders: Map<string, number> =
      counts.get(violation.file.package) ?? new Map();
    counts.set(violation.file.package, folders);
    const slash: number = violation.file.path.indexOf("/");
    const folder: string =
      slash === -1 ? "(src)" : violation.file.path.slice(0, slash);
    folders.set(folder, (folders.get(folder) ?? 0) + 1);
  }
  const summary: string[] = [...counts]
    .map(([pkg, folders]: [string, Map<string, number>]): [string, number, string] => {
      const sorted: [string, number][] = [...folders].sort(
        (a: [string, number], b: [string, number]): number =>
          b[1] - a[1] || (a[0] < b[0] ? -1 : 1),
      );
      const total: number = sorted.reduce(
        (sum: number, entry: [string, number]): number => sum + entry[1],
        0,
      );
      return [
        pkg,
        total,
        sorted
          .map((entry: [string, number]): string => `${entry[0]} ${entry[1]}`)
          .join(", "),
      ];
    })
    .sort(
      (a: [string, number, string], b: [string, number, string]): number =>
        b[1] - a[1] || (a[0] < b[0] ? -1 : 1),
    )
    .map(
      (entry: [string, number, string]): string =>
        `  ${entry[0]} ${entry[1]}: ${entry[2]}`,
    );
  throw new Error(
    [
      `${rule}: ${violations.length} violations`,
      ...summary,
      ...lines.map(
        (line: [string, number, string]): string =>
          `${line[0]}:${line[1]} ${line[2]}`,
      ),
    ].join("\n"),
  );
}
