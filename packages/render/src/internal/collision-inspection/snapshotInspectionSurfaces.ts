import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieMeshRayCaster } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionPath } from "../../scene/AutoMovieRenderInspectionPath";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { readDrawnRanges } from "../camera-inspection/readDrawnRanges";

/*
 * Snapshot the posed surfaces a camera draws, in world metres, each indexed for
 * ray queries by the engine's mesh ray caster.
 *
 * Every visible mesh on the camera's layers whose world box `admit` accepts is
 * read triangle by triangle over its drawn index ranges. Each vertex goes
 * through the mesh's own `getVertexPosition` and world matrix, so morph
 * targets and linear or dual-quaternion skinning give the posed surface the
 * frame draws; a skinned mesh's box is recomputed from its current pose first.
 * With `opaqueOnly`, triangles of transparent or transmissive materials are
 * left out, since the frame shows what lies behind them.
 *
 * Instanced and batched meshes, whose copies the vertex reader does not place,
 * and meshes with a material that displaces vertices on the GPU cannot be
 * reproduced on the CPU. When `admit` accepts their box, for a displaced mesh
 * the box grown by the displacement's largest reach, their paths are listed in
 * `skipped` instead of read.
 *
 * Returns the surfaces in traversal order, or a failure when the triangles to
 * read exceed `triangleBudget`.
 */
export function snapshotInspectionSurfaces(
  props: snapshotInspectionSurfaces.IProps,
): snapshotInspectionSurfaces.IResult {
  const {
    scene,
    camera,
    admit,
    opaqueOnly,
    triangleBudget,
  }: snapshotInspectionSurfaces.IProps = props;
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();

  // 1. Choose the meshes and count their drawn triangles before reading any.
  const chosen: ISnapshotInspectionSurfacesChosen[] = [];
  const skipped: string[] = [];
  const world: THREE.Box3 = new THREE.Box3();
  let triangles: number = 0;
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      !AutoMovieRenderThreeKind.isMesh(object) ||
      !object.layers.test(camera.layers)
    )
      return;
    const path: string = AutoMovieRenderInspectionPath.pathOf({
      root: scene,
      object,
    });
    const ranges: readDrawnRanges.IRange[] = readDrawnRanges(object);
    if (ranges.length === 0) return;
    const local: THREE.Box3 | null = boxOf(object);
    if (local === null || local.isEmpty()) return;
    // A displacement map moves each vertex along its normal by at most its
    // reach, so the drawn surface stays inside the box grown by it.
    const displaced: readDrawnRanges.IRange[] = ranges.filter(
      (range: readDrawnRanges.IRange): boolean =>
        hasMaterialDisplacement(range.material),
    );
    world
      .copy(local)
      .expandByScalar(
        Math.max(
          0,
          ...displaced.map((range: readDrawnRanges.IRange): number =>
            displacementReach(range.material),
          ),
        ),
      )
      .applyMatrix4(object.matrixWorld);
    if (!admit(world)) return;
    if (
      displaced.length !== 0 ||
      AutoMovieRenderThreeKind.isInstancedMesh(object) ||
      AutoMovieRenderThreeKind.isBatchedMesh(object)
    ) {
      skipped.push(path);
      return;
    }
    let corners: number = 0;
    for (const range of ranges) {
      const complete: number = Math.floor((range.end - range.start) / 3);
      corners += complete * 3;
      if (!opaqueOnly || drawsOpaque(range.material)) triangles += complete;
    }
    chosen.push({ object, path, ranges, corners });
  });
  if (triangles > triangleBudget)
    return {
      success: false,
      reason: `Reading the posed surfaces needs more than ${triangleBudget} triangles.`,
    };

  // 2. Read each chosen mesh's posed world triangles and index them.
  const surfaces: snapshotInspectionSurfaces.ISurface[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const { object, path, ranges, corners } of chosen) {
    const index: THREE.BufferAttribute | null = object.geometry.index;
    const count: number = object.geometry.getAttribute("position").count;
    const positions: number[] = [];
    const vertices: number[] = [];
    const materials: THREE.Material[] = [];
    const append: (vertex: number) => void = prepareAppendVertex(
      object,
      point,
      count,
      corners,
      positions,
    );
    for (const range of ranges) {
      if (opaqueOnly && !drawsOpaque(range.material)) continue;
      for (let i: number = range.start; i + 2 < range.end; i += 3)
        for (let k: number = 0; k < 3; ++k) {
          const vertex: number = index === null ? i + k : index.getX(i + k);
          append(vertex);
          vertices.push(vertex);
          if (k === 0) materials.push(range.material);
        }
    }
    if (materials.length === 0) continue;
    surfaces.push({
      object,
      path,
      node: nodeOf(scene, object),
      positions,
      vertices,
      materials,
      mirrored: object.matrixWorld.determinant() < 0,
      caster: AutoMovieEngineGeometry.createMeshRayCaster({
        positions,
        normals: null,
        uvs: null,
        indices: null,
        skin: null,
      }),
    });
  }
  return { success: true, value: { surfaces, skipped, triangles } };
}

/*
 * Append a world vertex, sampling each source index at its first drawn corner.
 * On a small draw range, keep offsets into the emitted positions instead of
 * allocating pose storage for the full vertex attribute.
 */
function prepareAppendVertex(
  object: THREE.Mesh,
  point: THREE.Vector3,
  count: number,
  corners: number,
  positions: number[],
): (vertex: number) => void {
  function prepareDense(
    previous?: ReadonlyMap<number, number>,
  ): (vertex: number) => void {
    const posed: Float64Array = new Float64Array(count * 3);
    const read: Uint8Array = new Uint8Array(count);
    if (previous !== undefined)
      for (const [vertex, offset] of previous) {
        posed[vertex * 3] = positions[offset]!;
        posed[vertex * 3 + 1] = positions[offset + 1]!;
        posed[vertex * 3 + 2] = positions[offset + 2]!;
        read[vertex] = 1;
      }
    return (vertex: number): void => {
      if (read[vertex] === 0) {
        object.getVertexPosition(vertex, point).applyMatrix4(
          object.matrixWorld,
        );
        posed[vertex * 3] = point.x;
        posed[vertex * 3 + 1] = point.y;
        posed[vertex * 3 + 2] = point.z;
        read[vertex] = 1;
      }
      positions.push(
        posed[vertex * 3]!,
        posed[vertex * 3 + 1]!,
        posed[vertex * 3 + 2]!,
      );
    };
  }
  // Allow room for map entries before preferring them to packed dense buffers.
  if (!Number.isSafeInteger(count) || count <= 16 * corners)
    return prepareDense();

  const offsets: Map<number, number> = new Map();
  let appendDense: ((vertex: number) => void) | undefined;
  return (vertex: number): void => {
    if (appendDense !== undefined) {
      appendDense(vertex);
      return;
    }
    // Preserve typed-array reads for invalid indices, including a fractional
    // index whose coordinate offset can still reach a previously posed value.
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count) {
      appendDense = prepareDense(offsets);
      offsets.clear();
      appendDense(vertex);
      return;
    }
    const offset: number | undefined = offsets.get(vertex);
    if (offset !== undefined) {
      positions.push(
        positions[offset]!,
        positions[offset + 1]!,
        positions[offset + 2]!,
      );
      return;
    }
    object.getVertexPosition(vertex, point).applyMatrix4(object.matrixWorld);
    offsets.set(vertex, positions.length);
    positions.push(+point.x, +point.y, +point.z);
  };
}

/*
 * Types of the posed-surface snapshot.
 */
export namespace snapshotInspectionSurfaces {
  /*
   * The scene, the camera whose layers choose what is drawn, and the filters.
   */
  export interface IProps {
    /*
     * The settled scene, before inspection overlays are installed.
     */
    scene: THREE.Scene;

    /*
     * The camera the frame is drawn through.
     */
    camera: THREE.Camera;

    /*
     * Whether a mesh's posed world box can matter to the query.
     */
    admit: (box: THREE.Box3) => boolean;

    /*
     * Whether to leave out triangles of transparent or transmissive materials.
     */
    opaqueOnly: boolean;

    /*
     * Most triangles the snapshot may read.
     */
    triangleBudget: number;
  }

  /*
   * The snapshot, or why it was not taken.
   */
  export type IResult = ISuccess | IFailure;

  export interface ISuccess {
    /*
     * The surfaces were read.
     */
    success: true;

    /*
     * The surfaces, the meshes left out and the triangles read.
     */
    value: ISnapshot;
  }

  export interface IFailure {
    /*
     * The triangles to read exceed the budget.
     */
    success: false;

    /*
     * How far the budget fell short.
     */
    reason: string;
  }

  /*
   * The read surfaces and what was left out.
   */
  export interface ISnapshot {
    /*
     * One entry per read mesh, in traversal order.
     */
    surfaces: ISurface[];

    /*
     * Paths of drawn meshes that cannot be reproduced on the CPU.
     */
    skipped: string[];

    /*
     * Triangles counted against the budget.
     */
    triangles: number;
  }

  /*
   * One mesh's posed world triangles and their ray index.
   */
  export interface ISurface {
    /*
     * The mesh.
     */
    object: THREE.Mesh;

    /*
     * Its inspection path.
     */
    path: string;

    /*
     * Name of the scene's direct child it belongs to: the scene node id of a
     * built scene, empty when unnamed.
     */
    node: string;

    /*
     * World metres, nine per triangle in triangle order.
     */
    positions: number[];

    /*
     * The mesh's own vertex index of each triangle corner, three per triangle.
     */
    vertices: number[];

    /*
     * The material each triangle is drawn with.
     */
    materials: THREE.Material[];

    /*
     * Whether the world matrix mirrors, which swaps the side a triangle shows.
     */
    mirrored: boolean;

    /*
     * Ray queries over `positions`, whose triangle ordinals index the arrays
     * above.
     */
    caster: IAutoMovieMeshRayCaster;
  }

  /*
   * Whether a material draws opaque, so nothing behind it shows through.
   */
  export function opaque(material: THREE.Material): boolean {
    return drawsOpaque(material);
  }

  /*
   * Whether a triangle the ray along `direction` hits is drawn from that side.
   *
   * Three culls by the side a triangle shows: a `FrontSide` material draws a
   * triangle whose corners wind counter-clockwise on screen, a `BackSide` one
   * the others, and a `DoubleSide` one both. A world matrix that mirrors swaps
   * the two, as three swaps its front face for it. The screen winding is the
   * sign of the world normal against the ray, for perspective and orthographic
   * cameras alike.
   */
  export function drawn(
    surface: ISurface,
    triangle: number,
    direction: readonly number[],
  ): boolean {
    const side: THREE.Side = surface.materials[triangle]!.side;
    if (side === THREE.DoubleSide) return true;
    const p: readonly number[] = surface.positions;
    const at: number = triangle * 9;
    const ux: number = p[at + 3]! - p[at]!;
    const uy: number = p[at + 4]! - p[at + 1]!;
    const uz: number = p[at + 5]! - p[at + 2]!;
    const vx: number = p[at + 6]! - p[at]!;
    const vy: number = p[at + 7]! - p[at + 1]!;
    const vz: number = p[at + 8]! - p[at + 2]!;
    const facing: number =
      (uy * vz - uz * vy) * direction[0]! +
      (uz * vx - ux * vz) * direction[1]! +
      (ux * vy - uy * vx) * direction[2]!;
    const front: boolean = facing < 0 !== surface.mirrored;
    return side === THREE.FrontSide ? front : !front;
  }
}

/*
 * A mesh's local box for its current pose, or for all its instances.
 */
function boxOf(mesh: THREE.Mesh): THREE.Box3 | null {
  if (
    AutoMovieRenderThreeKind.isSkinnedMesh(mesh) ||
    AutoMovieRenderThreeKind.isInstancedMesh(mesh) ||
    AutoMovieRenderThreeKind.isBatchedMesh(mesh)
  ) {
    mesh.computeBoundingBox();
    return mesh.boundingBox;
  }
  if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox;
}

/*
 * The farthest a material's displacement map moves a vertex along its normal,
 * in the mesh's local units: three.js adds `map * scale + bias` with the map
 * read in [0, 1].
 */
function displacementReach(
  material: ISnapshotInspectionSurfacesDisplaced,
): number {
  const scale: number = material.displacementScale ?? 1;
  const bias: number = material.displacementBias ?? 0;
  return Math.max(Math.abs(bias), Math.abs(scale + bias));
}

/*
 * Whether a material draws opaque: neither blended nor transmissive.
 */
function drawsOpaque(material: THREE.Material): boolean {
  return (
    !material.transparent &&
    !(
      AutoMovieRenderThreeKind.isMeshPhysicalMaterial(material) &&
      material.transmission > 0
    )
  );
}

/*
 * Name of the scene's direct child that holds the object.
 */
function nodeOf(scene: THREE.Scene, object: THREE.Object3D): string {
  let current: THREE.Object3D = object;
  while (current.parent !== null && current.parent !== scene)
    current = current.parent;
  return current.name;
}

/*
 * Displacement fields of the stock materials that have a displacement map.
 */
interface ISnapshotInspectionSurfacesDisplaced extends THREE.Material {
  /*
   * Scale of the map's value, local units.
   */
  readonly displacementScale?: number;

  /*
   * Offset added after scaling, local units.
   */
  readonly displacementBias?: number;
}

interface ISnapshotInspectionSurfacesChosen {
  object: THREE.Mesh;
  path: string;
  ranges: readDrawnRanges.IRange[];
  corners: number;
}
