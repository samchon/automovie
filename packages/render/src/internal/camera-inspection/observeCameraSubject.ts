import { AutoMovieEngineProductionValidation } from "@automovie/engine";
import type { IAutoMovieCameraInspection, IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";
import {
  Box3,
  Frustum,
  Matrix4,
  Mesh,
  Object3D,
  Plane,
  Scene,
  Vector3,
} from "three";
import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { boundCameraSubject } from "./boundCameraSubject";
import { crossesFrustumPlane } from "./crossesFrustumPlane";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";
import { sampleCameraOcclusion } from "./sampleCameraOcclusion";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";

/*
 * Requires an unsuppressed chain all the way to the supplied beauty scene.
 */
function isDisplayed(scene: Scene, target: Object3D): boolean {
  for (
    let object: Object3D | null = target;
    object !== null;
    object = object.parent
  ) {
    if (!object.visible) return false;
    if (object === scene) return true;
  }
  return false;
}

/*
 * Copies and admits an externally certified enclosing world box.
 */
function toBounds(input: IAutoMovieSubjectBox): Box3 | undefined {
  const result: Box3 = new Box3(
    new Vector3(input.min.x, input.min.y, input.min.z),
    new Vector3(input.max.x, input.max.y, input.max.z),
  );
  return result.isEmpty() ? undefined : result;
}

/* Keep overridden geometry and skin queries on the live surface path. */
function hasStockCameraBounds(mesh: Mesh): boolean {
  const skin: AutoMovieRenderSkinnedMesh | undefined =
    AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  const meshPrototype: Mesh =
    skin === undefined ? Mesh.prototype : AutoMovieRenderSkinnedMesh.prototype;
  if (
    Object.getPrototypeOf(mesh) !== meshPrototype ||
    mesh.getVertexPosition !== meshPrototype.getVertexPosition ||
    Object.getOwnPropertyDescriptor(mesh, "geometry")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "matrixWorld")?.get !== undefined ||
    mesh.geometry.getAttribute !== THREE.BufferGeometry.prototype.getAttribute ||
    mesh.geometry.computeBoundingBox !==
      THREE.BufferGeometry.prototype.computeBoundingBox
  )
    return false;
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  return skin === undefined
    ? hasStockCameraAttribute(position)
    : skin.computeBoundingBox ===
        AutoMovieRenderSkinnedMesh.prototype.computeBoundingBox &&
        skin.tolerance === AutoMovieRenderSkinnedMesh.prototype.tolerance &&
        !skin.geometry.morphAttributes.position?.length &&
        [position, skinIndex, skinWeight].every(hasStockCameraAttribute);
}

/* The bounds and skin readers can sample these attributes without user hooks. */
function hasStockCameraAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined,
): boolean {
  return (
    attribute !== undefined &&
    attribute.getX === THREE.BufferAttribute.prototype.getX &&
    attribute.getY === THREE.BufferAttribute.prototype.getY &&
    attribute.getZ === THREE.BufferAttribute.prototype.getZ &&
    attribute.getW === THREE.BufferAttribute.prototype.getW &&
    Object.getOwnPropertyDescriptor(attribute, "array")?.get === undefined
  );
}

/*
 * Tests the most inward corner with slack scaled to distance arithmetic.
 */
function outsidePlane(box: Box3, plane: Plane): boolean {
  const { x, y, z } = plane.normal;
  const xx: number = x * (x >= 0 ? box.max.x : box.min.x);
  const yy: number = y * (y >= 0 ? box.max.y : box.min.y);
  const zz: number = z * (z >= 0 ? box.max.z : box.min.z);
  const tolerance: number =
    32 *
    Number.EPSILON *
    (1 + Math.abs(xx) + Math.abs(yy) + Math.abs(zz) + Math.abs(plane.constant));
  return xx + yy + zz + plane.constant < -tolerance;
}

/* Grade one subject and retain settled geometry when no sparse ray will run. */
export function observeCameraSubject(
  props: AutoMovieRenderInspectionCamera.IObserveProps,
  prepared?: IPreparedCameraSubject,
): IAutoMovieCameraInspection.IResult {
  const { camera, scene, target, maxOcclusionRatio, pixels } = props;
  function unavailable(): IAutoMovieCameraInspection.IResult {
    return AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection(
      {
        framing: "unavailable",
        maxOcclusionRatio,
        pixels,
      },
    );
  }
  if (target === undefined || !isDisplayed(scene, target)) return unavailable();

  camera.updateWorldMatrix(true, false);
  target.updateWorldMatrix(true, true);
  const meshes: Mesh[] | undefined =
    props.targetBounds === undefined && scene.overrideMaterial === null
      ? listCameraSubjectMeshes(target, camera)
      : undefined;
  const bounds: Box3 | undefined =
    props.targetBounds === undefined
      ? meshes === undefined
        ? undefined
        : boundCameraSubject(meshes)
      : toBounds(props.targetBounds);
  const projection: Matrix4 = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  if (bounds === undefined) return unavailable();
  // A singular projection has a frustum plane without a normal, which bounds
  // nothing; Three would normalize that plane by its zero length.
  if (projection.determinant() === 0) return unavailable();

  const frustum: Frustum = new Frustum().setFromProjectionMatrix(
    projection,
    camera.coordinateSystem,
    camera.reversedDepth,
  );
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
  if (prepared !== undefined && meshes?.every(hasStockCameraBounds)) {
    prepared.meshes = meshes;
    prepared.bounds = bounds;
  }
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
          projection,
          frustum,
          triangleBudget,
        })
      : undefined;
  return AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection(
    {
      framing,
      maxOcclusionRatio,
      pixels,
      witnesses,
    },
  );
}
