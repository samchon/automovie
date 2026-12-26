import * as THREE from "three";

import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import type { IProbeSurface } from "./IProbeSurface";

/**
 * Every surface of the scene a camera with `layers` draws, one for each
 * instance of an instanced mesh, with its world bounds.
 */
export function collectProbeSurfaces(
  scene: THREE.Scene,
  layers: THREE.Layers,
): readonly IProbeSurface[] {
  const surfaces: IProbeSurface[] = [];
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!layers.test(object.layers)) return;
    if (!isMesh(object)) {
      if (!isLine(object) && !isPoints(object)) return;
      object.geometry.computeBoundingBox();
      push(object.geometry.boundingBox!, object.matrixWorld, (): null => null);
      return;
    }
    const mesh: THREE.Mesh = object;
    const count: number = mesh.geometry.getAttribute("position")?.count ?? 0;
    if (count === 0) return;
    // Each vertex as drawn, morphed and skinned, in the frame of the mesh.
    let posed: Float64Array | undefined;
    const read = (): Float64Array => {
      if (posed !== undefined) return posed;
      posed = new Float64Array(count * 3);
      const point: THREE.Vector3 = new THREE.Vector3();
      for (let vertex: number = 0; vertex < count; ++vertex)
        mesh.getVertexPosition(vertex, point).toArray(posed, vertex * 3);
      return posed;
    };
    const local: THREE.Box3 = new THREE.Box3().setFromArray(read());
    const place = (world: THREE.Matrix4): void => {
      // A room holds every probe in it, and stands still while they are measured.
      let placed: Float64Array | undefined;
      push(
        local,
        world,
        (): Float64Array => (placed ??= placeTriangles(mesh, read(), world)),
      );
    };
    if (!isInstancedMesh(mesh)) return place(mesh.matrixWorld);
    for (let instance: number = 0; instance < mesh.count; ++instance) {
      const world: THREE.Matrix4 = new THREE.Matrix4();
      mesh.getMatrixAt(instance, world);
      place(world.premultiply(mesh.matrixWorld));
    }
  });
  return surfaces;

  function push(
    local: THREE.Box3,
    world: THREE.Matrix4,
    triangles: IProbeSurface["triangles"],
  ): void {
    const box: THREE.Box3 = local.clone().applyMatrix4(world);
    if (!box.isEmpty()) surfaces.push({ box, triangles });
  }
}

/** World corners of the triangles in a mesh's draw range. */
function placeTriangles(
  mesh: THREE.Mesh,
  posed: Float64Array,
  world: THREE.Matrix4,
): Float64Array {
  const { index, drawRange }: THREE.BufferGeometry = mesh.geometry;
  const last: number = Math.min(
    index?.count ?? posed.length / 3,
    drawRange.start + drawRange.count,
  );
  const corners: number = Math.max(
    0,
    Math.floor((last - drawRange.start) / 3) * 3,
  );
  const placed: Float64Array = new Float64Array(corners * 3);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let corner: number = 0; corner < corners; ++corner) {
    const at: number = drawRange.start + corner;
    point
      .fromArray(posed, (index?.getX(at) ?? at) * 3)
      .applyMatrix4(world)
      .toArray(placed, corner * 3);
  }
  return placed;
}
