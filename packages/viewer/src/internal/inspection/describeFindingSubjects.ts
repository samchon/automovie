import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { listFindingSubjects } from "./listFindingSubjects";

/**
 * Write what a finding concerns for a reader, each object with its part in
 * brackets, such as `herd [instance 17] / fence`. No code reads it back.
 */
export function describeFindingSubjects(
  finding: IAutoMovieInspectionDiagnostics.IFinding,
): string {
  return listFindingSubjects(finding)
    .map(
      ({ path, part }: IAutoMovieInspectionDiagnostics.ISubject): string =>
        `${path || "(root)"}${
          part === undefined
            ? ""
            : ` [${part.name}${part.index === undefined ? "" : ` ${part.index}`}]`
        }`,
    )
    .join(" / ");
}
