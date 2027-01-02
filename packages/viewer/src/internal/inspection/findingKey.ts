import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Group findings by checker, evidence key, code and ordered paths across observations. */
export function findingKey(finding: IAutoMovieInspectionDiagnostics.IFinding): string {
  let key: string = `${finding.check.length}:${finding.check}|${finding.key.length}:${finding.key}|`;
  key += finding.code === undefined ? "-" : `${finding.code.length}:${finding.code}`;
  key += `|${finding.paths.length}`;
  for (let i: number = 0; i < finding.paths.length; ++i) {
    const path: string = finding.paths[i]!;
    key += `|${path.length}:${path}`;
  }
  return key;
}
