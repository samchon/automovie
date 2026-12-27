import * as THREE from "three";

import type { IAutoMovieRenderSectionLayer } from "../../scene/inspection/IAutoMovieRenderSectionLayer";
import { isObjectVisibleInHierarchy } from "../displayed-geometry/isObjectVisibleInHierarchy";
import type { IInspectionIdentities } from "../inspection-identity/IInspectionIdentities";
import { listRenderInspectionPaths } from "../inspection-identity/listRenderInspectionPaths";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import { readInspectionIdentities } from "../inspection-identity/readInspectionIdentities";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Read the surface that each path pattern draws now, in world metres with its
 * morphs, skinning and the copies of instanced meshes. The scene's world
 * matrices must be current.
 *
 * `left` leaves out what the request hides and what the inspection added. A
 * pattern that then selects no drawn mesh is refused.
 */
export function readSectionLayers(
  scene: THREE.Scene,
  patterns: ReadonlySet<string>,
  left: (path: string, identity: string, object: THREE.Object3D) => boolean,
): IAutoMovieRenderSectionLayer[] {
  const identities: IInspectionIdentities = readInspectionIdentities(scene);
  const layers: { layer: string; positions: number[]; indices: number[] }[] = [...patterns].map(
    (layer: string) => ({ layer, positions: [], indices: [] }),
  );
  const matchers: ReturnType<typeof prepareInspectionPatterns>[] = layers.map(
    ({ layer }) => prepareInspectionPatterns([layer]),
  );
  for (const { path, object } of listRenderInspectionPaths(scene)) {
    if (
      !isMesh(object) ||
      isBatchedMesh(object) ||
      !object.geometry.hasAttribute("position")
    )
      continue;
    const identity: string = identities.objects.get(object)!;
    const chosen: typeof layers = layers.filter((_, at: number): boolean =>
      matchers[at]!(path, identity),
    );
    if (
      chosen.length === 0 ||
      !isObjectVisibleInHierarchy(object) ||
      left(path, identity, object)
    )
      continue;
    const posed: Float64Array = readPose(object);
    const faces: number[] = readFaces(object.geometry);
    for (const world of listPlacements(object))
      for (const { positions, indices } of chosen) {
        const base: number = positions.length / 3;
        const point: THREE.Vector3 = new THREE.Vector3();
        for (let i: number = 0; i < posed.length; i += 3) {
          point.fromArray(posed, i).applyMatrix4(world);
          positions.push(point.x, point.y, point.z);
        }
        for (const vertex of faces) indices.push(base + vertex);
      }
  }
  for (const { layer, indices } of layers)
    if (indices.length === 0)
      throw new Error(`The section layer "${layer}" selects no drawn mesh`);
  return layers;
}

/** Every vertex as drawn, in the frame of its mesh. */
function readPose(mesh: THREE.Mesh): Float64Array {
  const count: number = mesh.geometry.getAttribute("position").count;
  const posed: Float64Array = new Float64Array(count * 3);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < count; ++i)
    mesh.getVertexPosition(i, point).toArray(posed, i * 3);
  return posed;
}

/** Vertex triples of the faces in the draw range. */
function readFaces(
  { index, drawRange, attributes }: THREE.BufferGeometry,
): number[] {
  const end: number = Math.min(
    index?.count ?? attributes.position!.count,
    drawRange.start + drawRange.count,
  );
  const faces: number[] = [];
  for (let k: number = drawRange.start; k < end; ++k)
    faces.push(index === null ? k : index.getX(k));
  return faces;
}

/** The world matrix of a mesh, or one for each of its instances. */
function listPlacements(mesh: THREE.Mesh): THREE.Matrix4[] {
  if (!isInstancedMesh(mesh)) return [mesh.matrixWorld];
  return Array.from(
    { length: mesh.count },
    (_: unknown, i: number): THREE.Matrix4 => {
      const world: THREE.Matrix4 = new THREE.Matrix4();
      mesh.getMatrixAt(i, world);
      return world.premultiply(mesh.matrixWorld);
    },
  );
}
