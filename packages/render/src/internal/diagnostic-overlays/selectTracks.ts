import * as THREE from "three";

import { matchInspectionPath } from "../inspection-identity/matchInspectionPath";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { ITrack } from "./ITrack";
import { MAXIMUM_TRACKS } from "./MAXIMUM_TRACKS";

/** Resolve the shallowest match of each pattern and share overlapping paths. */
export function selectTracks(
  scene: THREE.Scene,
  patterns: readonly string[],
): ITrack[] {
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
    let matches: boolean = false;
    for (const [path, object] of first) {
      if (!matchInspectionPath(path, pattern)) continue;
      matches = true;
      const names: string[] = path === "" ? [] : path.split("/");
      if (
        names.some((_name, depth) =>
          matchInspectionPath(names.slice(0, depth).join("/"), pattern),
        )
      )
        continue;
      if (!selected.has(path))
        selected.set(path, {
          path,
          object,
          active: undefined,
          parents: [],
          placed: undefined,
          previous: undefined,
          segments: [],
        });
      if (selected.size > MAXIMUM_TRACKS)
        throw new Error(
          "A trail can select at most " + MAXIMUM_TRACKS + " scene paths",
        );
    }
    if (!matches)
      throw new Error('Trail pattern "' + pattern + '" matches no object');
  }
  return [...selected.values()];
}
