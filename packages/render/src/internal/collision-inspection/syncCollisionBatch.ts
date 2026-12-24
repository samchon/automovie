import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import { collisionGroupKey } from "./collisionGroupKey";
import { explainUnreadInstances } from "./explainUnreadInstances";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { readBoundCollisionInstances } from "./readBoundCollisionInstances";
import { readCollisionCapsules } from "./readCollisionCapsules";
import { readCollisionInstances } from "./readCollisionInstances";

const UNBOUNDED_BUDGET: ICollectCollisionPartsBudget = {
  posedVertices: null,
};

/**
 * Read again the parts of a batch that may have moved.
 *
 * An instance is read when its own placement changed. Every part is read when
 * the mesh, its geometry, material or record changed, and in every frame for a
 * batch that plays a cycle, whose members have no version to compare. A batch at
 * rest costs the comparison alone.
 *
 * @param batch Its `fresh` parts are replaced.
 * @param readings Geometry readings of the world.
 * @returns False when the parts themselves changed: one appeared, went away or
 *   joined another group. The world is then built anew.
 */
export function syncCollisionBatch(
  batch: IPersistentCollisionBatch,
  readings: ICollisionGeometryReadings,
): boolean {
  const { mesh, fresh, members }: IPersistentCollisionBatch = batch;
  fresh.clear();
  const capsules: AutoMovieRenderCollisionSource.ICapsules | undefined =
    readBoundCollisionCapsules(mesh);
  if ((capsules !== undefined) !== batch.capsules) return false;
  const instanced: THREE.InstancedMesh | undefined =
    capsules === undefined && isInstancedMesh(mesh) ? mesh : undefined;
  if (capsules === undefined && instanced === undefined) return false;

  const before: IPersistentCollisionBatch.IShared | null = batch.shared;
  const instances: AutoMovieRenderCollisionSource.IInstances | undefined =
    instanced === undefined
      ? undefined
      : readBoundCollisionInstances(instanced);
  const cyclic: boolean = mesh.userData.automovieFormationCycle !== undefined;
  const rigid: IRigidGeometry | undefined = readings.readRigid?.(mesh.geometry);
  const unread: string | undefined =
    instanced === undefined
      ? explainUnreadMesh(mesh)
      : explainUnreadInstances(instanced, cyclic);
  const numbers: number[] = [
    ...mesh.matrixWorld.elements,
    cyclic ? 1 : 0,
    ...(instanced !== undefined
      ? [instanced.count]
      : typeof capsules!.radius === "number"
        ? [capsules!.radius]
        : capsules!.radius),
  ];
  for (const values of [capsules?.points ?? instances?.slots, capsules?.segments])
    if (values)
      for (let i: number = 0; i < values.length; ++i) numbers.push(values[i]!);
  const source: object | undefined = instances;
  const whole: boolean =
    before === null ||
    cyclic ||
    rigid === undefined ||
    rigid !== before.rigid ||
    unread !== before.unread ||
    source !== before.source ||
    numbers.length !== before.numbers.length ||
    numbers.some((value: number, i: number): boolean => value !== before.numbers[i]);
  batch.shared = { source, rigid, unread, numbers };

  let expected: number = members.size;
  let moved: Set<number> | undefined;
  if (instanced !== undefined) {
    moved = takeMovedPlacements(batch, instanced, whole);
    if (!whole) {
      if (moved.size === 0) return true;
      expected = 0;
      for (const index of moved) if (batch.drawn[index]) ++expected;
    }
  } else if (!whole) return true;

  let known: boolean = true;
  function add(
    part: IAutoMovieSceneCollision.IPart,
    surface?: ICollisionPartSurface,
    reason?: string,
  ): void {
    fresh.set(part.id, { part, surface, reason });
    const member: IPersistentBodyProxy | undefined = members.get(part.id);
    if (
      member === undefined ||
      member.groupKey !== collisionGroupKey(part.group)
    )
      known = false;
  }
  if (capsules !== undefined)
    readCollisionCapsules(mesh, batch.path, capsules, UNBOUNDED_BUDGET, add);
  else
    readCollisionInstances(
      instanced!, batch.path, UNBOUNDED_BUDGET, add, readings,
      whole ? undefined : (index: number): boolean => moved!.has(index),
      batch.placements,
    );
  if (whole && instanced !== undefined)
    for (let i: number = 0; i < instanced.count; ++i)
      batch.drawn[i] =
        new THREE.Matrix4().fromArray(batch.placements, i * 16).determinant() !== 0;
  return before === null || (known && fresh.size === expected);
}

/** Take over every placement and name the instances whose placement changed. */
function takeMovedPlacements(
  batch: IPersistentCollisionBatch,
  mesh: THREE.InstancedMesh,
  whole: boolean,
): Set<number> {
  const moved: Set<number> = new Set();
  if (batch.placements.length !== mesh.count * 16) {
    batch.placements = new Float64Array(mesh.count * 16);
    batch.drawn = new Array(mesh.count).fill(false);
  }
  const placement: THREE.Matrix4 = new THREE.Matrix4();
  const held: Float64Array = batch.placements;
  for (let index: number = 0; index < mesh.count; ++index) {
    readInstancePlacement(mesh, index, placement);
    const elements: readonly number[] = placement.elements;
    let same: boolean = !whole;
    for (let i: number = 0; same && i < 16; ++i)
      same = held[index * 16 + i] === elements[i];
    if (same) continue;
    held.set(elements, index * 16);
    if (!whole) moved.add(index);
  }
  return moved;
}
