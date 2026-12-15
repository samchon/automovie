import * as THREE from "three";

import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSprite } from "../three-kinds/isSprite";
import { readRenderInspectionPath } from "./readRenderInspectionPath";

/**
 * List every object of a scene that three.js draws, each with its inspection
 * path, in traversal order.
 *
 * Meshes, lines, points and sprites are listed whether or not they are
 * visible, because a path names a part of the scene, not a state of it.
 * Groups, bones, lights and cameras are not listed; their names appear as
 * segments of the paths beneath them.
 *
 * ```ts
 * for (const { path } of listInspectionPaths(scene)) console.log(path);
 * ```
 */
export function listRenderInspectionPaths(
  root: THREE.Object3D,
): IAutoMovieRenderInspectionPath[] {
  const paths: IAutoMovieRenderInspectionPath[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (
      isMesh(object) ||
      isLine(object) ||
      isPoints(object) ||
      isSprite(object)
    )
      paths.push({ path: readRenderInspectionPath({ root, object }), object });
  });
  return paths;
}
