import * as THREE from "three";

import { applyAuxiliaryMaterial } from "../raster-processing/applyAuxiliaryMaterial";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import type { IRepeatBatchState } from "./IRepeatBatchState";
import type { IRepeatPool } from "./IRepeatPool";
import { REPEAT_BATCHES } from "./REPEAT_BATCHES";
import { REPEAT_POOLS } from "./REPEAT_POOLS";
import { isRepeatable } from "./isRepeatable";

/** A mesh that an instance can stand for. */
type IRepeated = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

/**
 * The fewest meshes that are drawn as one. Four save three draws. The material of
 * the group changes its program at most twice in a pass, to the instanced one and back.
 */
const FEWEST: number = 4;

/**
 * The greatest cosine between two axes that still count as square to each other. It
 * turns a normal by as much, a thousandth of a step of an 8 bit colour, so that a
 * highlight does not move either.
 */
const SQUARE: number = 1 / 255_000;

/**
 * Draw a beauty picture with the meshes that repeat in it as instances.
 *
 * Visible meshes with one geometry, one material, one mask of layers and one shadow
 * role are drawn by one call for the picture and one for each shadow map instead of
 * one for each mesh. The meshes stay in the scene and stand back for this draw
 * alone, so guide passes, masks, picks and collision read them as they were built.
 *
 * The cost of a draw is linear in the meshes of the scene. A mesh keeps its own
 * draw where {@link isRepeatable} says so, in a group of fewer than four, and with a
 * sheared place, whose normals an instance cannot turn. The instances of a group are
 * culled together. Unchanged instance matrices skip GPU uploads; partial changes
 * queue minimal contiguous update ranges.
 *
 * @reference [three.js InstancedMesh](https://github.com/mrdoob/three.js/blob/r187/src/objects/InstancedMesh.js) and
 *   [its normals](https://github.com/mrdoob/three.js/blob/r187/src/renderers/shaders/ShaderChunk/defaultnormal_vertex.glsl.js):
 *   the instanced draw and what it cannot turn
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawWithRepeats(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  draw: () => void,
  shown?: readonly THREE.Object3D[],
): void {
  const alike: readonly IRepeated[][] =
    scene.overrideMaterial === null
      ? collect(shown ?? listShownObjects(scene))
      : [];
  if (alike.length === 0) {
    draw();
    return;
  }

  // The places are read here, so no later step brings them up to date again.
  const follows: boolean = scene.matrixWorldAutoUpdate;
  if (follows) scene.updateMatrixWorld();
  const pool: IRepeatPool = prepare(renderer);
  const restore: (() => void)[] = [];
  const scratch: THREE.Matrix4 = new THREE.Matrix4();
  let used: number = 0;
  try {
    scene.matrixWorldAutoUpdate = false;
    for (const meshes of alike) {
      const plain: IRepeated[] = [];
      const mirrored: IRepeated[] = [];
      for (const mesh of meshes) {
        if (!isSquare(mesh.matrixWorld)) continue;
        if (mesh.matrixWorld.determinant() < 0) mirrored.push(mesh);
        else plain.push(mesh);
      }
      if (plain.length >= FEWEST) stand(plain, false);
      if (mirrored.length >= FEWEST) stand(mirrored, true);
    }
    draw();
  } finally {
    for (const step of restore.reverse()) step();
    scene.matrixWorldAutoUpdate = follows;
  }

  /** Let one instanced mesh stand for a group during the draw. */
  function stand(group: readonly IRepeated[], mirrored: boolean): void {
    const first: IRepeated = group[0]!;
    const slotIndex: number = used++;
    const batch: THREE.InstancedMesh = lend(pool, slotIndex, group.length);
    const state: IRepeatBatchState = pool.states[slotIndex]!;
    batch.name = first.name;
    batch.geometry = first.geometry;
    batch.material = first.material;
    batch.count = group.length;
    batch.layers.mask = first.layers.mask;
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    // Three turns the front of a mesh by the place of the whole mesh, so a mirrored
    // group stands in a mirror and its instances undo that.
    batch.matrixWorld.makeScale(mirrored ? -1 : 1, 1, 1);
    const changed: boolean = writeDirtyMatrices(batch, state, group, mirrored, scratch);
    if (
      changed ||
      state.geometry !== first.geometry ||
      state.count !== group.length ||
      state.mirrored !== mirrored
    ) {
      batch.boundingSphere = null;
      state.geometry = first.geometry;
      state.count = group.length;
      state.mirrored = mirrored;
    }
    scene.add(batch);
    restore.push((): void => {
      scene.remove(batch);
      batch.geometry = pool.geometry;
      batch.material = pool.material;
    });
    for (const mesh of group) restore.push(applyAuxiliaryMaterial(mesh, null));
  }
}

/**
 * Write only modified matrix slots into `batch.instanceMatrix` and schedule
 * minimal contiguous GPU upload ranges. Unchanged frames write zero elements
 * and preserve any already-queued ranges from an unconsumed prior draw.
 */
function writeDirtyMatrices(
  batch: THREE.InstancedMesh,
  state: IRepeatBatchState,
  group: readonly IRepeated[],
  mirrored: boolean,
  scratch: THREE.Matrix4,
): boolean {
  const matrices: THREE.InstancedBufferAttribute = batch.instanceMatrix;
  const array: THREE.TypedArray = matrices.array;
  const capacity: number = matrices.count;
  const count: number = group.length;

  if (!state.initialized) {
    for (let at: number = 0; at < count; ++at) {
      const world: THREE.Matrix4 = group[at]!.matrixWorld;
      const source: readonly number[] = mirrored
        ? scratch.multiplyMatrices(batch.matrixWorld, world).elements
        : world.elements;
      const base: number = at * 16;
      for (let i: number = 0; i < 16; ++i) array[base + i] = source[i]!;
    }
    state.initialized = true;
    state.pendingFull = true;
    matrices.clearUpdateRanges();
    matrices.needsUpdate = true;
    return true;
  }

  let first: number = capacity;
  let end: number = 0;
  for (let at: number = 0; at < count; ++at) {
    const world: THREE.Matrix4 = group[at]!.matrixWorld;
    const source: readonly number[] = mirrored
      ? scratch.multiplyMatrices(batch.matrixWorld, world).elements
      : world.elements;
    const base: number = at * 16;
    let slotChanged: boolean = false;
    for (let i: number = 0; i < 16; ++i) {
      if (!Object.is(array[base + i], Math.fround(source[i]!))) {
        slotChanged = true;
        break;
      }
    }
    if (slotChanged) {
      for (let i: number = 0; i < 16; ++i) array[base + i] = source[i]!;
      if (first === capacity) first = at;
      end = at + 1;
      if (!state.pendingFull) state.dirty[at] = 1;
    }
  }

  if (end === 0) return false;

  if (state.pendingFull) {
    matrices.needsUpdate = true;
    return true;
  }

  // A culled draw can leave ranges pending, even beyond the current group.
  state.first = Math.min(state.first, first);
  state.end = Math.max(state.end, end);
  matrices.clearUpdateRanges();
  let runStart: number = -1;
  for (let at: number = state.first; at <= state.end; ++at) {
    const isDirty: boolean = at < state.end && state.dirty[at] !== 0;
    if (isDirty && runStart === -1) runStart = at;
    else if (!isDirty && runStart !== -1) {
      if (runStart === 0 && at === capacity) state.pendingFull = true;
      else matrices.addUpdateRange(runStart * 16, (at - runStart) * 16);
      runStart = -1;
    }
  }
  matrices.needsUpdate = true;
  return true;
}

/** The groups of enough meshes that differ by nothing but their places. */
function collect(shown: readonly THREE.Object3D[]): IRepeated[][] {
  // Few scenes repeat much, so the meshes of each geometry are only counted first,
  // and nothing else is asked of a mesh whose geometry has too few.
  const counts: Map<THREE.BufferGeometry, number> = new Map();
  let most: number = 0;
  for (const object of shown) {
    if (object.constructor !== THREE.Mesh) continue;
    const { geometry }: THREE.Mesh = object as THREE.Mesh;
    const count: number = (counts.get(geometry) ?? 0) + 1;
    counts.set(geometry, count);
    if (count > most) most = count;
  }
  if (most < FEWEST) return [];

  const groups: Map<string, IRepeated[]> = new Map();
  for (const object of shown) {
    const count: number | undefined = counts.get(
      (object as THREE.Mesh).geometry,
    );
    if (count === undefined || count < FEWEST || !isRepeatable(object))
      continue;
    const { geometry, material, layers, castShadow, receiveShadow } = object;
    const alike: string = `${geometry.id} ${material.id} ${layers.mask} ${castShadow} ${receiveShadow}`;
    const group: IRepeated[] | undefined = groups.get(alike);
    if (group === undefined) groups.set(alike, [object]);
    else group.push(object);
  }
  return [...groups.values()].filter(({ length }): boolean => length >= FEWEST);
}

/** Whether the axes of a place stand square to each other. */
function isSquare({ elements: e }: THREE.Matrix4): boolean {
  for (const [a, b] of AXES) {
    const across: number =
      e[a]! * e[b]! + e[a + 1]! * e[b + 1]! + e[a + 2]! * e[b + 2]!;
    const sizes: number =
      (e[a]! * e[a]! + e[a + 1]! * e[a + 1]! + e[a + 2]! * e[a + 2]!) *
      (e[b]! * e[b]! + e[b + 1]! * e[b + 1]! + e[b + 2]! * e[b + 2]!);
    if (across * across > SQUARE * SQUARE * sizes) return false;
  }
  return true;
}

/** The first elements of the columns of a matrix, in pairs. */
const AXES: readonly (readonly [number, number])[] = [
  [0, 4],
  [4, 8],
  [8, 0],
];

function prepare(renderer: Pick<THREE.WebGLRenderer, "render">): IRepeatPool {
  let pool: IRepeatPool | undefined = REPEAT_POOLS.get(renderer);
  if (pool === undefined) {
    pool = {
      batches: [],
      states: [],
      geometry: new THREE.BufferGeometry(),
      material: new THREE.MeshBasicMaterial(),
    };
    REPEAT_POOLS.set(renderer, pool);
  }
  return pool;
}

/** The instanced mesh of one group, made again only where it is too small. */
function lend(
  pool: IRepeatPool,
  at: number,
  count: number,
): THREE.InstancedMesh {
  const held: THREE.InstancedMesh | undefined = pool.batches[at];
  if (held !== undefined && held.instanceMatrix.count >= count) return held;
  held?.dispose();
  const batch: THREE.InstancedMesh = new THREE.InstancedMesh(
    pool.geometry,
    pool.material,
    count,
  );
  batch.matrixAutoUpdate = false;
  batch.matrixWorldAutoUpdate = false;
  const state: IRepeatBatchState = {
    initialized: false,
    pendingFull: false,
    first: count,
    end: 0,
    geometry: null,
    count: 0,
    mirrored: false,
    dirty: new Uint8Array(count),
  };
  batch.instanceMatrix.onUpload((): void => {
    state.pendingFull = false;
    if (state.end !== 0) {
      state.dirty.fill(0, state.first, state.end);
      state.first = count;
      state.end = 0;
    }
    batch.instanceMatrix.clearUpdateRanges();
  });
  REPEAT_BATCHES.add(batch);
  pool.batches[at] = batch;
  pool.states[at] = state;
  return batch;
}
