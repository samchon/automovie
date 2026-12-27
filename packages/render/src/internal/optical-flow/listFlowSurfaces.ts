import * as THREE from "three";

import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IFlowState } from "./IFlowState";
import type { IFlowSurface } from "./IFlowSurface";
import { readFlowTopology } from "./readFlowTopology";

/**
 * List the meshes the camera draws of a scene that wears
 * `makeOutlineBodyMaterial`, and give each the texels its vertices go to.
 *
 * A mesh the renderer leaves out as outside the view is left out here too. A
 * mesh that would pass `capacity` gets no texels, and smaller ones after it
 * still do.
 *
 * @param capacity The texels there are.
 */
export function listFlowSurfaces(
  topologies: IFlowState["topologies"],
  scene: THREE.Scene,
  camera: THREE.Camera,
  capacity: number,
): IFlowSurface[] {
  const frustum: THREE.Frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
    camera.coordinateSystem,
    camera.reversedDepth,
  );
  topologies.begin();
  const surfaces: IFlowSurface[] = [];
  let used: number = 0;
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isMesh(object) || !object.layers.test(camera.layers)) return;
    const body: number | undefined = (
      [object.material].flat()[0] as THREE.ShaderMaterial | undefined
    )?.uniforms?.uBody?.value;
    const vertices: number = object.geometry.getAttribute("position")?.count ?? 0;
    const copies: number = isInstancedMesh(object)
      ? object.count
      : isBatchedMesh(object)
        ? object.maxInstanceCount
        : 1;
    const texels: number = vertices * copies;
    if (body === undefined || texels === 0) return;
    if (object.frustumCulled && !frustum.intersectsObject(object)) return;
    const members: unknown = object.userData.automovieSlots;
    const fits: boolean = used + texels <= capacity;
    surfaces.push({
      mesh: object,
      topology: readFlowTopology(topologies, object.geometry),
      vertices,
      copies,
      members:
        isInstancedMesh(object) && Array.isArray(members)
          ? (members as number[]).slice(0, copies)
          : undefined,
      body,
      offset: fits ? used : -1,
    });
    if (fits) used += texels;
  });
  return surfaces;
}
