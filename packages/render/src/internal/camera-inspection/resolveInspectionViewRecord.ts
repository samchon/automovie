import type {
  IAutoMovieInspectionCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import { observedProjection } from "./observedProjection";

/**
 * The record of a placed camera, its target one metre ahead when the camera was
 * not aimed here.
 */
export function resolveInspectionViewRecord(
  text: string,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  raster: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
  target?: IAutoMovieVector3,
): IAutoMovieInspectionCamera {
  camera.updateMatrixWorld(true);
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const ahead: THREE.Vector3 = position.clone().add(forward);
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
    .transformDirection(camera.matrixWorld)
    .normalize();
  const orthographic: boolean =
    isOrthographicCamera(camera);
  const projectionIdentity:
    | IAutoMovieInspectionCamera.IProjectionIdentity
    | undefined = observedProjection(camera, raster);
  return {
    view: text,
    projection: orthographic ? "orthographic" : "perspective",
    position: { x: position.x, y: position.y, z: position.z },
    target: target ?? { x: ahead.x, y: ahead.y, z: ahead.z },
    up: { x: up.x, y: up.y, z: up.z },
    fovDeg: isPerspectiveCamera(camera) ? camera.fov : null,
    metresPerPixel: isOrthographicCamera(camera)
      ? (camera.top - camera.bottom) / raster.height
      : null,
    near: camera.near,
    far: camera.far,
    ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
  };
}
