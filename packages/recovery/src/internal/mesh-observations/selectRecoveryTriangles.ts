import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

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
  let sourceIds: number[] | undefined;
  const vertexCount: number = source.verticesMm.length;
  for (let face: number = 0; face < source.triangles.length; ++face) {
    const triangle = source.triangles[face]!;
    let corner: number = -1;
    if (source.verticesMm[triangle[0]!] === undefined) corner = 0;
    else if (source.verticesMm[triangle[1]!] === undefined) corner = 1;
    else if (source.verticesMm[triangle[2]!] === undefined) corner = 2;
    if (corner < 0) {
      if (sourceIds !== undefined) sourceIds.push(face);
    } else {
      if (sourceIds === undefined) {
        sourceIds = new Array<number>(face);
        for (let k: number = 0; k < face; ++k) sourceIds[k] = k;
      }
      findings.push(recoveryAdmissionFinding(
        `$input.triangles[${face}][${corner}]`,
        triangle[corner],
        `A source vertex address in [0, ${vertexCount}).`,
        "Valid source triangle addresses required; the triangle is left out",
        "Use an existing registered mesh vertex.",
      ));
    }
  }
  if (sourceIds === undefined)
    return {
      triangles: source.triangles,
      findings,
      restoreLineage: (record) => record,
      locateLineage: (record) => record,
      restoreSlab: (slab) => slab,
    };
  const keptIds: number[] = sourceIds;
  const places: Map<number, number> = new Map(
    keptIds.map((id: number, at: number): [number, number] => [id, at]),
  );
  function restore(faces: readonly number[]): number[] {
    return faces.map((face: number): number => keptIds[face]!);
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
    triangles: keptIds.map((id: number) => source.triangles[id]!),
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
          face: keptIds[occurrence.face]!,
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
