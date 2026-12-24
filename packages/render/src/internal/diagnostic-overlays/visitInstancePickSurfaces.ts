import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { matchesTopologyInput } from "../collision-inspection/matchesTopologyInput";
import { readBoundCollisionInstances } from "../collision-inspection/readBoundCollisionInstances";
import { readInspectionSurface } from "../collision-inspection/readInspectionSurface";
import type { IInstancePickSource } from "../formation-instancing/IInstancePickSource";
import { INSTANCE_PICK_SOURCES } from "../formation-instancing/INSTANCE_PICK_SOURCES";
import type { IRigidPartRange } from "../formation-instancing/IRigidPartRange";
import type { IRigidPartRanges } from "../formation-instancing/IRigidPartRanges";
import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { readRigidPickBounds } from "../formation-instancing/readRigidPickBounds";
import { instanceSlotPath } from "../inspection-identity/instanceSlotPath";
import { joinInspectionPath } from "../inspection-identity/joinInspectionPath";
import type { IInstancePickObservation } from "./IInstancePickObservation";

/**
 * Stream only rigid copies whose placed bounds meet the ray. Keep coincident
 * parts separate for shared-edge removal. A modified binding is reported as
 * stale before consulting any cached box, even when that box misses the ray.
 * With `wanted`, only parts at those inspection paths are read.
 */
export function visitInstancePickSurfaces(
  scene: THREE.Scene,
  mesh: THREE.InstancedMesh,
  ranges: readonly IDrawnMaterialRange[],
  admit: (box: THREE.Box3) => boolean,
  visit: (
    surface: IInspectionSurface,
    observation: IInstancePickObservation,
  ) => void,
  cache: Map<IRigidPartRanges, THREE.Box3 | null>,
  wanted?: ReadonlySet<string>,
): "visited" | "unbound" | "stale" {
  const source: IInstancePickSource | undefined = INSTANCE_PICK_SOURCES.get(
    mesh,
  );
  if (source === undefined) return "unbound";
  const { geometry, parts, explicit } = source;
  const formation: AutoMovieRenderCollisionSource.IInstances | undefined =
    source.prototype === undefined
      ? readBoundCollisionInstances(mesh)
      : undefined;
  // Formation slots belong to the collision binding of the selected tier.
  // General sets already publish their slot order for the semantic mask.
  const slots: readonly number[] | undefined = source.prototype === undefined
    ? formation?.slots
    : mesh.userData.automovieSlots;
  if (
    mesh.parent !== source.root ||
    mesh.geometry !== geometry ||
    !matchesTopologyInput(parts.input, geometry, "buffers") ||
    geometry.groups.length !== parts.ranges.length ||
    slots === undefined || mesh.count > slots.length ||
    (explicit !== undefined && mesh.count > explicit.length) ||
    mesh.morphTexture !== null ||
    mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender ||
    mesh.getVertexPosition !== THREE.Mesh.prototype.getVertexPosition
  ) return "stale";
  for (const [i, group] of geometry.groups.entries()) {
    const original: IRigidPartRange = parts.ranges[i]!;
    if (group.start !== original.start || group.start + group.count !== original.end ||
        group.materialIndex !== i) return "stale";
  }
  const names: string[] = [];
  let part: number = 0;
  for (const range of ranges) {
    while (part < parts.ranges.length && parts.ranges[part]!.end <= range.start)
      ++part;
    const original: IRigidPartRange | undefined = parts.ranges[part++];
    if (
      original === undefined ||
      range.start < original.start ||
      range.end > original.end
    )
      return "stale";
    names.push(original.id);
  }

  let bounds: THREE.Box3 | null | undefined = cache.get(parts);
  if (bounds === undefined) {
    bounds = readRigidPickBounds(parts, geometry);
    cache.set(parts, bounds);
  }
  if (
    bounds === null ||
    geometry.boundingBox === null ||
    !bounds.equals(geometry.boundingBox)
  )
    return "stale";
  const root: string = formation?.id ?? source.root.name;
  const local: THREE.Matrix4 = new THREE.Matrix4();
  const world: THREE.Matrix4 = new THREE.Matrix4();
  const box: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let index: number = 0; index < mesh.count; ++index) {
    readInstancePlacement(mesh, index, local);
    world.multiplyMatrices(mesh.matrixWorld, local);
    if (!admit(box.copy(bounds).applyMatrix4(world))) continue;
    // A withdrawn slot has zero scale and contributes no triangle.
    if (local.determinant() === 0) continue;
    const member: number | string =
      explicit === undefined ? (slots[index] ?? index) : explicit[index]!;
    const prefix: string = typeof member === "number"
      ? instanceSlotPath(root, member)
      : joinInspectionPath(root, `member/${member}`);
    for (const [i, range] of ranges.entries()) {
      const path: string = joinInspectionPath(prefix, `part/${names[i]!}`);
      if (wanted !== undefined && !wanted.has(path)) continue;
      const surface: IInspectionSurface | null = readInspectionSurface(
        scene,
        {
          object: mesh,
          path,
          ranges: [range],
          corners: 3 * Math.floor((range.end - range.start) / 3),
        },
        point,
        true,
        world,
      );
      if (surface !== null)
        visit(surface, { source, mesh, index, member, start: range.start, world });
    }
  }
  return "visited";
}
