import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshIncidencePreparation,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";

/**
 * Prepare source vertex aliases and face incidence for an indexed observed
 * mesh.
 */
export function prepareRecoveryMeshIncidence(
  input: Pick<IAutoMovieRecoveryInput, "triangles" | "exactCoordinateAliases">,
  vertices: IAutoMovieRecoveryInput["verticesMm"],
): IAutoMovieRecoveryMeshIncidencePreparation.IResult {
  const aliases: Map<string, number> = new Map();
  const vertexCount: number = vertices.length;
  const canon: Int32Array = new Int32Array(vertexCount);
  if (!input.exactCoordinateAliases) {
    for (let i: number = 0; i < vertexCount; ++i) canon[i] = i;
  } else {
    for (let i: number = 0; i < vertexCount; ++i) {
      const p: Readonly<AutoMovieVector3Tuple> = vertices[i]!;
      // Finite coordinates print as JSON would, -0 as 0, so exact aliases are unchanged.
      const key: string = `${p[0]},${p[1]},${p[2]}`;
      let found: number | undefined = aliases.get(key);
      if (found === undefined) {
        found = i;
        aliases.set(key, i);
      }
      canon[i] = found;
    }
  }
  const mesh: IPrepareRecoveryMeshIncidenceMesh = {
    vertices,
    triangles: input.triangles,
    canon,
  };
  const faceEdges: Map<number, Set<number>> = new Map();
  const vertexFaces: Map<number, Set<number>> = new Map();
  function addEdge(a: number, b: number, ti: number): void {
    const key: number = keyRecoveryMeshEdge(a, b);
    let set: Set<number> | undefined = faceEdges.get(key);
    if (set === undefined) {
      set = new Set();
      faceEdges.set(key, set);
    }
    set.add(ti);
    let vSet: Set<number> | undefined = vertexFaces.get(a);
    if (vSet === undefined) {
      vSet = new Set();
      vertexFaces.set(a, vSet);
    }
    vSet.add(ti);
  }
  const triCount: number = mesh.triangles.length;
  for (let ti: number = 0; ti < triCount; ti++) {
    const t: [number, number, number] = mesh.triangles[ti]!;
    const a: number = canon[t[0]]!;
    const b: number = canon[t[1]]!;
    const c: number = canon[t[2]]!;
    addEdge(a, b, ti);
    addEdge(b, c, ti);
    addEdge(c, a, ti);
  }
  return {
    aliases,
    canon,
    mesh,
    faceEdges,
    vertexFaces,
    edgeKey: keyRecoveryMeshEdge,
  };
}

interface IPrepareRecoveryMeshIncidenceMesh {
  vertices: IAutoMovieRecoveryInput["verticesMm"];
  triangles: IAutoMovieRecoveryInput["triangles"];
  canon: Int32Array;
}
