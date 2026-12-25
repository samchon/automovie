import type { IAutoMovieCameraInspection } from "@automovie/interface";
import { Box3, Mesh, Plane } from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { boundCameraSubject } from "./boundCameraSubject";
import { copyCameraSubjectBox } from "./copyCameraSubjectBox";
import { crossesFrustumPlane } from "./crossesFrustumPlane";
import { gradeOcclusion } from "./gradeOcclusion";
import { hasStockCameraBounds } from "./hasStockCameraBounds";
import { isDisplayed } from "./isDisplayed";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";
import { outsidePlane } from "./outsidePlane";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { projectedRectangle } from "./projectedRectangle";
import { sampleCameraOcclusion } from "./sampleCameraOcclusion";

/** Grade one subject and retain settled geometry when no sparse ray will run. */
export function observeCameraSubject(
  props: AutoMovieRenderInspectionCamera.IObserveProps,
  prepared?: IPreparedCameraSubject,
): IAutoMovieCameraInspection.IResult {
  const { camera, scene, target, maxOcclusionRatio, pixels } = props;
  function unavailable(): IAutoMovieCameraInspection.IResult {
    return gradeOcclusion({
      framing: "unavailable",
      maxOcclusionRatio,
      pixels,
    });
  }
  if (target === undefined || !isDisplayed(scene, target)) return unavailable();

  if (prepared?.worldCurrent !== true) {
    updateWorldPlacement(camera);
    updateWorldPlacement(target, true);
  }
  const meshes: Mesh[] | undefined =
    props.targetBounds === undefined && scene.overrideMaterial === null
      ? listCameraSubjectMeshes(target, camera, prepared?.three)
      : undefined;
  const bounds: Box3 | undefined =
    props.targetBounds === undefined
      ? meshes === undefined
        ? undefined
        : boundCameraSubject(meshes)
      : copyCameraSubjectBox(props.targetBounds);
  const cameraScene: ICameraRayScene = prepared?.cameraScene ??
    prepareCameraRayScene(scene, camera, prepared?.three ?? STOCK_CAMERA_THREE);
  const { projection, frustum }: ICameraRayScene = cameraScene;
  if (bounds === undefined) return unavailable();
  // A singular projection has a frustum plane without a normal, which bounds
  // nothing; Three would normalize that plane by its zero length.
  if (projection.determinant() === 0) return unavailable();

  const framing: IAutoMovieCameraInspection.Framing =
    // Three orders the normalized inward planes right, left, bottom, top, far, near.
    outsidePlane(bounds, frustum.planes[5])
      ? "before-near"
      : outsidePlane(bounds, frustum.planes[4])
        ? "past-far"
        : frustum.planes
              .slice(0, 4)
              .some((plane: Plane): boolean => outsidePlane(bounds, plane))
          ? "outside"
          : frustum.planes
                .slice(0, 4)
                .some((plane: Plane): boolean =>
                  crossesFrustumPlane(bounds, plane),
                )
            ? "crosses-side"
            : "possible";
  if (
    prepared !== undefined &&
    (prepared.cameraScene === undefined || prepared.retainStock === true) &&
    meshes?.every(
      (mesh: Mesh): boolean => hasStockCameraBounds(mesh, prepared.three),
    )
  ) {
    prepared.meshes = meshes;
    prepared.bounds = bounds;
  }
  if (prepared?.readScreenBox === true &&
      (framing === "possible" ||
        framing === "crosses-side" ||
        framing === "outside"))
    prepared.screenBox = projectedRectangle(bounds, projection, false);
  const triangleBudget: number = props.triangleBudget ?? 0;
  const witnesses: IAutoMovieCameraInspection.IWitnesses | undefined =
    (framing === "possible" || framing === "crosses-side") &&
    pixels === undefined &&
    triangleBudget > 0
      ? sampleCameraOcclusion({
          scene,
          camera,
          target,
          bounds,
          cameraScene,
          triangleBudget,
          ...(prepared?.worldCurrent === true ? { worldCurrent: true as const } : {}),
        })
      : undefined;
  return gradeOcclusion({
    framing,
    maxOcclusionRatio,
    pixels,
    witnesses,
  });
}
