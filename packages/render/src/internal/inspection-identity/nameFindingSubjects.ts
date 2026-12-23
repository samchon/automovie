import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import type { ICollisionPartLayer } from "../collision-inspection/ICollisionPartLayer";
import { findInspectionSubjects } from "./findInspectionSubjects";

/**
 * Give each finding the drawn objects its identities stand for, where the scene
 * tells more than the identity does.
 *
 * A finding whose paths are inspection paths, or that names its subjects
 * itself, stays as it is.
 *
 * @param findings The findings of one placed sample.
 * @param root The placed root they were read from.
 * @param declared Identities the root's owner gave its objects itself.
 */
export function nameFindingSubjects(
  findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
  root: THREE.Object3D,
  declared?: Pick<ICollisionPartLayer, "ownership" | "opaque">,
): readonly IAutoMovieInspectionDiagnostics.IFinding[] {
  const wanted: Set<string> = new Set(
    findings.flatMap(
      ({
        paths,
        subjects,
      }: IAutoMovieInspectionDiagnostics.IFinding): readonly string[] =>
        subjects === undefined ? paths : [],
    ),
  );
  if (wanted.size === 0) return findings;
  const found: ReadonlyMap<string, IAutoMovieInspectionDiagnostics.ISubject> =
    findInspectionSubjects(root, wanted, declared);
  if (found.size === 0) return findings;
  return findings.map(
    (
      finding: IAutoMovieInspectionDiagnostics.IFinding,
    ): IAutoMovieInspectionDiagnostics.IFinding =>
      finding.subjects !== undefined ||
      !finding.paths.some((path: string): boolean => found.has(path))
        ? finding
        : {
            ...finding,
            subjects: finding.paths.map(
              (path: string): IAutoMovieInspectionDiagnostics.ISubject =>
                found.get(path) ?? { path },
            ),
          },
  );
}
