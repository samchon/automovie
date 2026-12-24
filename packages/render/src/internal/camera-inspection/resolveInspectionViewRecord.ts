import type {
  IAutoMovieInspectionCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { observedProjection } from "./observedProjection";
import { readCameraLens } from "./readCameraLens";

/**
 * The record of a placed camera, its target one metre ahead when the camera was
 * not aimed here.
 */
export function resolveInspectionViewRecord(
  text: string,
  camera: THREE.Camera,
  raster: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
  target?: IAutoMovieVector3,
): IAutoMovieInspectionCamera {
  updateWorldPlacement(camera);
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const ahead: THREE.Vector3 = position.clone().add(forward);
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
    .transformDirection(camera.matrixWorld)
    .normalize();
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(camera);
  const projectionIdentity:
    | IAutoMovieInspectionCamera.IProjectionIdentity
    | undefined = observedProjection(camera, raster);
  return {
    view: text,
    projection: lens.type,
    position: { x: position.x, y: position.y, z: position.z },
    target: target ?? { x: ahead.x, y: ahead.y, z: ahead.z },
    up: { x: up.x, y: up.y, z: up.z },
    fovDeg: lens.type === "perspective" ? lens.fovDeg : null,
    metresPerPixel:
      lens.type === "orthographic" ? lens.height / raster.height : null,
    near: lens.near,
    far: lens.far,
    ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
  };
}
