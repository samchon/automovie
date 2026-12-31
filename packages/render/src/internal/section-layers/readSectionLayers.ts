import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSectionPlane } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSectionLayer } from "../../scene/inspection/IAutoMovieRenderSectionLayer";
import { isPosedMesh } from "../collision-inspection/isPosedMesh";
import { isObjectVisibleInHierarchy } from "../displayed-geometry/isObjectVisibleInHierarchy";
import type { IInspectionIdentities } from "../inspection-identity/IInspectionIdentities";
import { listRenderInspectionPaths } from "../inspection-identity/listRenderInspectionPaths";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import { readInspectionIdentities } from "../inspection-identity/readInspectionIdentities";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";

const PLANE_MARGIN: number = 1e-6;

/**
 * Read the surface that each path pattern draws now, in world metres with its
 * morphs, skinning and the copies of instanced meshes. The scene's world
 * matrices must be current.
 *
 * `left` leaves out what the request hides and what the inspection added. A
 * pattern that then selects no drawn mesh is refused. When `section` is given,
 * rigid meshes and instances whose world bounds miss the section plane skip
 * vertex posing and triangle emission.
 */
export function readSectionLayers(
  scene: THREE.Scene,
  patterns: ReadonlySet<string>,
  left: (path: string, identity: string, object: THREE.Object3D) => boolean,
  section?: IAutoMovieSectionPlane,
): IAutoMovieRenderSectionLayer[] {
  const identities: IInspectionIdentities = readInspectionIdentities(scene);
  const layers: {
    layer: string;
    positions: number[];
    indices: number[];
    matched: boolean;
  }[] = [...patterns].map((layer: string) => ({
    layer,
    positions: [],
    indices: [],
    matched: false,
  }));
  const matchers: ReturnType<typeof prepareInspectionPatterns>[] = layers.map(
    ({ layer }) => prepareInspectionPatterns([layer]),
  );
  const plane: IPlaneTest | null = section === undefined
    ? null
    : preparePlaneTest(section);
  const point: THREE.Vector3 = new THREE.Vector3();
  const instanceWorld: THREE.Matrix4 = new THREE.Matrix4();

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
    const faces: number[] = readFaces(object.geometry);
    if (faces.length === 0) continue;
    for (const target of chosen) target.matched = true;

    const rigid: boolean = plane !== null && !isPosedMesh(object);
    let localBox: THREE.Box3 | null = null;
    if (rigid) {
      if (object.geometry.boundingBox === null)
        object.geometry.computeBoundingBox();
      localBox = object.geometry.boundingBox;
    }

    if (isInstancedMesh(object)) {
      const crossing: THREE.Matrix4[] = [];
      for (let i: number = 0; i < object.count; ++i) {
        object.getMatrixAt(i, instanceWorld);
        instanceWorld.premultiply(object.matrixWorld);
        if (
          plane !== null &&
          localBox !== null &&
          !boxCrossesPlane(localBox, instanceWorld, plane)
        )
          continue;
        crossing.push(instanceWorld.clone());
      }
      if (crossing.length === 0) continue;
      const posed: Float64Array = readPose(object);
      const scratch: Float64Array | undefined =
        chosen.length > 1 ? new Float64Array(posed.length) : undefined;
      for (const world of crossing)
        appendPosed(chosen, posed, faces, world, point, scratch);
    } else {
      if (
        plane !== null &&
        localBox !== null &&
        !boxCrossesPlane(localBox, object.matrixWorld, plane)
      )
        continue;
      const posed: Float64Array = readPose(object);
      appendPosed(chosen, posed, faces, object.matrixWorld, point);
    }
  }
  for (const { layer, matched } of layers)
    if (!matched)
      throw new Error(`The section layer "${layer}" selects no drawn mesh`);
  return layers.map(({ layer, positions, indices }) => ({
    layer,
    positions,
    indices,
  }));
}

interface IPlaneTest {
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly d: number;
}

function preparePlaneTest(section: IAutoMovieSectionPlane): IPlaneTest | null {
  const { x, y, z } = section.normal;
  const len: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (len === 0) return null;
  const nx: number = x / len;
  const ny: number = y / len;
  const nz: number = z / len;
  const d: number =
    nx * section.point.x + ny * section.point.y + nz * section.point.z;
  return { nx, ny, nz, d };
}

function boxCrossesPlane(
  box: THREE.Box3,
  world: THREE.Matrix4,
  { nx, ny, nz, d }: IPlaneTest,
): boolean {
  if (box.isEmpty()) return false;
  const { min, max } = box;
  const e: readonly number[] = world.elements;
  const m0: number = e[0]!;
  const m1: number = e[1]!;
  const m2: number = e[2]!;
  const m4: number = e[4]!;
  const m5: number = e[5]!;
  const m6: number = e[6]!;
  const m8: number = e[8]!;
  const m9: number = e[9]!;
  const m10: number = e[10]!;
  const m12: number = e[12]!;
  const m13: number = e[13]!;
  const m14: number = e[14]!;
  const cx: number = (min.x + max.x) * 0.5;
  const cy: number = (min.y + max.y) * 0.5;
  const cz: number = (min.z + max.z) * 0.5;
  const ex: number = (max.x - min.x) * 0.5;
  const ey: number = (max.y - min.y) * 0.5;
  const ez: number = (max.z - min.z) * 0.5;
  // Center in world space, projected onto plane normal.
  const wx: number = m0 * cx + m4 * cy + m8 * cz + m12;
  const wy: number = m1 * cx + m5 * cy + m9 * cz + m13;
  const wz: number = m2 * cx + m6 * cy + m10 * cz + m14;
  const dist: number = nx * wx + ny * wy + nz * wz - d;
  // Projected half-extent along plane normal: |n · (M * e_x)| + |n · (M * e_y)| + |n · (M * e_z)|.
  const reach: number =
    Math.abs(nx * m0 + ny * m1 + nz * m2) * ex +
    Math.abs(nx * m4 + ny * m5 + nz * m6) * ey +
    Math.abs(nx * m8 + ny * m9 + nz * m10) * ez;
  return Math.abs(dist) <= reach + PLANE_MARGIN;
}

function appendPosed(
  chosen: readonly { positions: number[]; indices: number[] }[],
  posed: Float64Array,
  faces: readonly number[],
  world: THREE.Matrix4,
  point: THREE.Vector3,
  scratch?: Float64Array,
): void {
  if (chosen.length === 1) {
    const { positions, indices } = chosen[0]!;
    const base: number = positions.length / 3;
    for (let i: number = 0; i < posed.length; i += 3) {
      point.fromArray(posed, i).applyMatrix4(world);
      positions.push(point.x, point.y, point.z);
    }
    for (const vertex of faces) indices.push(base + vertex);
    return;
  }
  // Transform posed vertices once across all matching section patterns.
  const transformed: Float64Array = scratch ?? new Float64Array(posed.length);
  for (let i: number = 0; i < posed.length; i += 3) {
    point.fromArray(posed, i).applyMatrix4(world);
    transformed[i] = point.x;
    transformed[i + 1] = point.y;
    transformed[i + 2] = point.z;
  }
  for (const { positions, indices } of chosen) {
    const base: number = positions.length / 3;
    for (let i: number = 0; i < transformed.length; ++i)
      positions.push(transformed[i]!);
    for (const vertex of faces) indices.push(base + vertex);
  }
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
