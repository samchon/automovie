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
      paths.set(body, known = !object ? [] : resolveContactMeshes(root, undefined, object, undefined)
        .map((mesh: Mesh): string => readRenderInspectionEntityPath({ root, object: mesh, frontiers })));
    }
    return known;
  }
  return contacts.flatMap(
    (
      { a, b, depth, drawn, start, end, endInclusive },
    ): readonly IAutoMovieSceneCollision.IAllowance[] =>
      pathsOf(a).flatMap(
        (first, i): readonly IAutoMovieSceneCollision.IAllowance[] =>
          (a === b ? pathsOf(b).slice(i + 1) : pathsOf(b)).map(
            (second): IAutoMovieSceneCollision.IAllowance => ({
              first,
              second,
              startSeconds: start,
              endSeconds: end,
              endInclusive,
              maxPenetration: Math.max(0, depth + drawn),
            }),
          ),
      ),
  );
}
