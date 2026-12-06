import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshIncidencePreparation,
} from "@automovie/interface";

/**
 * Prepare source vertex aliases and face incidence for an indexed observed
 * mesh.
 */
export function prepareRecoveryMeshIncidence(
  input: Pick<IAutoMovieRecoveryInput, "triangles" | "exactCoordinateAliases">,
  vertices: IAutoMovieRecoveryInput["verticesMm"],
): IAutoMovieRecoveryMeshIncidencePreparation.IResult {
  const aliases: Map<string, number> = new Map();
  const canon: Int32Array = Int32Array.from(
    vertices.map((p: Readonly<AutoMovieVector3Tuple>, i: number): number => {
      if (!input.exactCoordinateAliases) return i;
      // Finite coordinates print as JSON would, -0 as 0, so exact aliases are unchanged.
      const key: string = `${p[0]},${p[1]},${p[2]}`;
      if (!aliases.has(key)) aliases.set(key, i);
      return aliases.get(key)!;
    }),
  );
  const mesh: IPrepareRecoveryMeshIncidenceMesh = {
    vertices,
    triangles: input.triangles,
    canon,
  };
  const faceEdges: Map<string, Set<number>> = new Map();
  const vertexFaces: Map<number, Set<number>> = new Map();
  function edgeKey(a: number, b: number): string {
    return a < b ? `${a},${b}` : `${b},${a}`;
  }
  for (let ti: number = 0; ti < mesh.triangles.length; ti++) {
    const t: [number, number, number] = mesh.triangles[ti]!;
    for (let k: number = 0; k < 3; k++) {
      const a: number = canon[t[k]!]!,
        b: number = canon[t[(k + 1) % 3]!]!;
      const key: string = edgeKey(a, b);
      if (!faceEdges.has(key)) faceEdges.set(key, new Set());
      if (!vertexFaces.has(a)) vertexFaces.set(a, new Set());
      faceEdges.get(key)!.add(ti);
      vertexFaces.get(a)!.add(ti);
    }
  }
  return { aliases, canon, mesh, faceEdges, vertexFaces, edgeKey };
}

interface IPrepareRecoveryMeshIncidenceMesh {
  vertices: IAutoMovieRecoveryInput["verticesMm"];
  triangles: IAutoMovieRecoveryInput["triangles"];
  canon: Int32Array;
}
