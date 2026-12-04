import path from "node:path";

import type { IScenarioEntry } from "./IScenarioEntry";

/** Keep the default coverage set tied to component cases in Evidence packages. */
export function isScenarioCoverageComponent(
  entry: IScenarioEntry,
  packages: ReadonlySet<string>,
): boolean {
  const segments: string[] = entry.file.split(path.sep);
  const owner: string = entry.kind === "legacy" ? segments[3]! : entry.owner;
  return (
    packages.has(owner) &&
    entry.id.startsWith(`test_${owner}_`) &&
    (entry.kind === "unit" ||
      (entry.kind === "legacy" && segments.length === 6) ||
      (entry.kind === "integration" && segments[0] === "packages"))
  );
}
