import * as THREE from "three";

import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { selectInspectionPath } from "../inspection-identity/selectInspectionPath";

/**
 * Compute fallback framing bounds for a single-point selection: the drawn
 * bounds of each selected ancestor owner (nearest first), followed by the
 * whole scene box when non-empty.
 */
export function readInspectionFallbackBounds(
  inspection: Pick<IAutoMovieRenderInspectionHandle, "selected" | "bounds">,
  scene: THREE.Object3D,
): IAutoMovieRenderViewerSubjectBounds[] {
  const owners: Set<string> = new Set();
  let paths: string[] = [...inspection.selected];
  while (paths.length !== 0) {
    paths = paths.flatMap((path: string): string[] => {
      const cut: number = path.lastIndexOf("/");
      return cut === -1 ? [] : [path.slice(0, cut)];
    });
    for (const path of paths) owners.add(path);
  }
  const boxes: IAutoMovieRenderViewerSubjectBounds[] = [];
  for (const path of owners) {
    const box: IAutoMovieRenderViewerSubjectBounds | null = inspection.bounds({
      type: "pattern",
      pattern: selectInspectionPath(path, true),
    });
    if (box !== null) boxes.push(box);
  }
  const whole: THREE.Box3 = new THREE.Box3().setFromObject(scene);
  if (!whole.isEmpty()) boxes.push(whole);
  return boxes;
}
