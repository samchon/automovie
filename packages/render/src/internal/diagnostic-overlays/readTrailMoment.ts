import * as THREE from "three";

import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { ISampleInspectionTrailsProps } from "./ISampleInspectionTrailsProps";
import type { ITrack } from "./ITrack";
import type { ITrailMoment } from "./ITrailMoment";
import type { ITrailPlace } from "./ITrailPlace";
import { ancestors } from "./ancestors";
import { stillPlacedAtPath } from "./stillPlacedAtPath";

/** Read every followed path of the scene as it is placed now. */
export function readTrailMoment(
  props: Pick<ISampleInspectionTrailsProps, "scene" | "inspect">,
  tracks: readonly ITrack[],
  scope: number | null,
): ITrailMoment {
  props.scene.updateMatrixWorld(true);
  let missing: Map<string, ITrack> | undefined;
  for (const track of tracks) {
    if (
      track.object !== undefined &&
      stillPlacedAtPath(props.scene, track.object, track.path)
    )
      continue;
    track.object = undefined;
    (missing ??= new Map()).set(track.path, track);
  }
  if (missing !== undefined)
    props.scene.traverse((object: THREE.Object3D): void => {
      if (missing.size === 0) return;
      const path: string = readRenderInspectionPath({
        root: props.scene,
        object,
      });
      const track: ITrack | undefined = missing.get(path);
      if (track === undefined) return;
      track.object = object;
      missing.delete(path);
    });
  const places: Map<string, ITrailPlace> = new Map();
  for (const { path, object } of tracks) {
    if (object === undefined) continue;
    const origin: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
      object.matrixWorld,
    );
    places.set(path, {
      object,
      parents: ancestors(object),
      origin,
      reading: props.inspect?.(path, object, origin),
    });
  }
  return { scope, places };
}
