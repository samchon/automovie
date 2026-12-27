import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { ITrack } from "./ITrack";

/**
 * Resolve the shallowest match of each pattern and share overlapping paths. A pattern
 * that matches nothing leaves a fault on the scene until the next selection.
 */
export function selectTracks(
  scene: THREE.Scene,
  patterns: readonly string[],
): ITrack[] {
  clearDrawFaults(scene, "trail-unmatched");
  const first: Map<string, THREE.Object3D> = new Map();
  scene.traverse((object: THREE.Object3D): void => {
    const path: string = readRenderInspectionPath({
      root: scene,
      object,
    });
    if (!first.has(path)) first.set(path, object);
  });
  const selected: Map<string, ITrack> = new Map();
  for (const pattern of patterns) {
    const matches: ReturnType<typeof prepareInspectionPatterns> =
      prepareInspectionPatterns([pattern]);
    let matched: boolean = false;
    for (const [path, object] of first) {
      if (!matches(path)) continue;
      matched = true;
      const names: string[] = path === "" ? [] : path.split("/");
      if (
        names.some((_name, depth) => matches(names.slice(0, depth).join("/")))
      )
        continue;
      if (!selected.has(path)) selected.set(path, { path, object });
    }
    if (!matched)
      setDrawFault(scene, {
        code: "trail-unmatched", about: pattern,
        message: `Trail pattern "${pattern}" matches no object, so it has no trail.`,
      });
  }
  return [...selected.values()];
}
