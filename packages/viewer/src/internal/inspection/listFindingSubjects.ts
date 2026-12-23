import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * What a finding concerns, in the order of its paths: the subjects it names, or
 * the whole object at each path when it names none.
 */
export function listFindingSubjects({
  paths,
  subjects,
}: IAutoMovieInspectionDiagnostics.IFinding): readonly IAutoMovieInspectionDiagnostics.ISubject[] {
  return (
    subjects ??
    paths.map(
      (path: string): IAutoMovieInspectionDiagnostics.ISubject => ({ path }),
    )
  );
}
