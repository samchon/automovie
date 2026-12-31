import * as THREE from "three";

import { cyclePose } from "../collision-inspection/cyclePose";
import type { IPopulationBatch } from "./IPopulationBatch";
import { readBoundFormationClip } from "./readBoundFormationClip";

/**
 * Three sorts a transparent draw by its object sphere's centre. In a
 * single-member draw the baked motion can move that centre even when
 * the instance matrix is unchanged. Use the same weighted vertex reader
 * as collision inspection, in mesh coordinates. Keep the all-phase
 * geometry bounds intact for culling, picking and other members.
 */
export function updateFormationSortCenter(
  mesh: THREE.InstancedMesh,
  batch: Pick<IPopulationBatch, "sorted">,
): void {
  const cycle = readBoundFormationClip(mesh);
  if (cycle === null) return;
  const { active: take, uniforms } = cycle;
  const raw: number = uniforms.automovieCycleAdvance.value;
  const advance: number = take.once && raw < 0 ? 0 : take.once && raw > 1 ? 1 : raw;
  const turn: number = take.once ? 0 : uniforms.automovieCycleTurn.value;
  // Placement and arrangement writes invalidate the sphere on every
  // tier. A camera move alone leaves the same local centre in force.
  const previous = batch.sorted;
  if (previous && previous.sphere === mesh.boundingSphere &&
      previous.take === take && Object.is(previous.advance, advance) && Object.is(previous.turn, turn)) return;
  const instance: THREE.Matrix4 = new THREE.Matrix4();
  mesh.getMatrixAt(0, instance);
  const positions = mesh.geometry.getAttribute("position");
  const read = cyclePose(mesh, 0, instance, instance, { positions }, cycle, cycle.active);
  if (read === null) return;
  const box: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let i = 0; i < positions.count; ++i)
    box.expandByPoint(read(i, point));
  if (box.isEmpty()) return;
  mesh.boundingSphere ??= new THREE.Sphere();
  const sphere: THREE.Sphere = mesh.boundingSphere;
  box.getBoundingSphere(sphere);
  // The raycaster also tests the undeformed instance, so its broad
  // phase must still enclose the original sphere around the new centre.
  const all: THREE.Sphere = mesh.geometry.boundingSphere!.clone().applyMatrix4(instance);
  sphere.radius = Math.max(sphere.radius, all.radius + all.center.distanceTo(sphere.center));
  batch.sorted = { sphere, take, advance, turn };
}
