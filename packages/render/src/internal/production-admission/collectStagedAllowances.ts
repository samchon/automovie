import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type { Mesh, Object3D } from "three";

import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { resolveContactMeshes } from "../inspection-identity/resolveContactMeshes";
import type { IStagedContact } from "./IStagedContact";

/**
 * Permit the drawn surfaces of staged bodies to touch where the bodies do, as deep as
 * their solids lie in each other within the statement of the author, and by what the
 * drawn surfaces stand out of these solids. Solids that keep a distance use that up first,
 * so a pair that is to stay clear is not excused by it.
 *
 * Whatever lies deeper is still drawn and named.
 *
 * @param objectOf The drawn model of a body, `undefined` for one that nothing shows.
 */
export function collectStagedAllowances(
  root: Object3D,
  contacts: readonly IStagedContact[],
  objectOf: (body: string) => Object3D | undefined,
): readonly IAutoMovieSceneCollision.IAllowance[] {
  const frontiers: NonNullable<Parameters<typeof readRenderInspectionEntityPath>[0]["frontiers"]> = new Map();
  const paths: Map<string, readonly string[]> = new Map();
  function pathsOf(body: string): readonly string[] {
    let known: readonly string[] | undefined = paths.get(body);
    if (!known) {
      const object: Object3D | undefined = objectOf(body);
      paths.set(body, known = !object ? [] : resolveContactMeshes(root, object)
        .map((mesh: Mesh): string => readRenderInspectionEntityPath({ root, object: mesh, frontiers })));
    }
    return known;
  }
  const result: IAutoMovieSceneCollision.IAllowance[] = [];
  for (let c: number = 0; c < contacts.length; ++c) {
    const { a, b, depth, drawn, start, end, endInclusive } = contacts[c]!;
    const pathsA: readonly string[] = pathsOf(a);
    if (pathsA.length === 0) continue;
    const same: boolean = a === b;
    const pathsB: readonly string[] = same ? pathsA : pathsOf(b);
    if (pathsB.length === 0) continue;
    const maxPenetration: number = Math.max(0, depth + drawn);
    for (let i: number = 0; i < pathsA.length; ++i) {
      const first: string = pathsA[i]!;
      const jStart: number = same ? i + 1 : 0;
      for (let j: number = jStart; j < pathsB.length; ++j)
        result.push({
          first,
          second: pathsB[j]!,
          startSeconds: start,
          endSeconds: end,
          endInclusive,
          maxPenetration,
        });
    }
  }
  return result;
}
