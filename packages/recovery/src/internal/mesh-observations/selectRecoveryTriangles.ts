import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
} from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import type { IRecoveryTriangleSelection } from "./IRecoveryTriangleSelection";

/**
 * Leave out the triangles that name a vertex which does not exist, so that the
 * rest of the mesh can be observed. Records about the selection are numbered as
 * in the source by the returned functions, which change nothing when every
 * triangle is usable.
 */
export function selectRecoveryTriangles(
  source: Pick<IAutoMovieRecoveryInput, "verticesMm" | "triangles">,
): IRecoveryTriangleSelection {
  const findings: IAutoMovieRecoveryError.IAdmission[] = [];
  const sourceIds: number[] = [];
  for (const [face, triangle] of source.triangles.entries()) {
    const corner: number = [0, 1, 2].findIndex(
      (at: number): boolean => source.verticesMm[triangle[at]!] === undefined,
    );
    if (corner < 0) sourceIds.push(face);
    else
      findings.push(recoveryAdmissionFinding(
        `$input.triangles[${face}][${corner}]`,
        triangle[corner],
        `A source vertex address in [0, ${source.verticesMm.length}).`,
        "Valid source triangle addresses required; the triangle is left out",
        "Use an existing registered mesh vertex.",
      ));
  }
  if (findings.length === 0)
    return {
      triangles: source.triangles,
      findings,
      restoreLineage: (record) => record,
      locateLineage: (record) => record,
      restoreSlab: (slab) => slab,
    };
  const places: Map<number, number> = new Map(
    sourceIds.map((id: number, at: number): [number, number] => [id, at]),
  );
  function restore(faces: readonly number[]): number[] {
    return faces.map((face: number): number => sourceIds[face]!);
  }
  function renumber(
    record: IAutoMovieRecoverySourceLineage,
    number: (faces: readonly number[]) => number[],
  ): IAutoMovieRecoverySourceLineage {
    return {
      ...record,
      sourceTriangleIds: number(record.sourceTriangleIds),
      ...(record.exactSourceTriangleIds === undefined
        ? {}
        : { exactSourceTriangleIds: number(record.exactSourceTriangleIds) }),
    };
  }
  return {
    triangles: sourceIds.map((id: number) => source.triangles[id]!),
    findings,
    restoreLineage: (record) => renumber(record, restore),
    locateLineage: (record) =>
      renumber(record, (faces: readonly number[]): number[] =>
        faces.map((face: number): number => places.get(face) ?? -1),
      ),
    restoreSlab: (slab): IAutoMovieRecoverySlabObservation => ({
      ...slab,
      sourceIncidence: {
        ...slab.sourceIncidence,
        occurrences: slab.sourceIncidence.occurrences.map((occurrence) => ({
          ...occurrence,
          face: sourceIds[occurrence.face]!,
        })),
      },
      components: slab.components.map((component) => ({
        ...component,
        sourceTriangleIds: restore(component.sourceTriangleIds),
      })),
      ports: slab.ports.map((port) => ({
        ...port,
        exactSourceTriangleIds: restore(port.exactSourceTriangleIds),
      })),
      issues: slab.issues.map((issue) => ({
        ...issue,
        sourceTriangleIds: restore(issue.sourceTriangleIds),
      })),
    }),
  };
}
