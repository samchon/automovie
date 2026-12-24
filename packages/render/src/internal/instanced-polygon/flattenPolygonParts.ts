import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";

/**
 * Flatten an actor's emitted polygon parts in bind-local space into one
 * merged geometry carrying the `automoviePart` ordinal attribute.
 *
 * Unlike `flattenRigidParts`, each polygon module built by
 * `buildHumanPolygonModule` already stores its vertices relative to its bone's
 * rest joint, so no opening world matrix is baked in: the vertex shader
 * applies each part's absolute rigid frame `p + q * v_local` directly from the
 * prepared display-row texture. Fresh `Float32Array` part-ordinal buffers are
 * wrapped directly in `THREE.BufferAttribute` (no `Float32BufferAttribute`
 * copy, matching #4706).
 */
export function flattenPolygonParts(
  parts: ReadonlyMap<string, THREE.Mesh>,
  order: readonly string[],
  owner: string,
): {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material;
  readonly partCount: number;
} {
  const clones: THREE.BufferGeometry[] = [];
  let material: THREE.Material | undefined;
  let merged: THREE.BufferGeometry | undefined;
  try {
    order.forEach((bone: string, ordinal: number): void => {
      const mesh: THREE.Mesh | undefined = parts.get(bone);
      if (mesh === undefined) return;
      if (material === undefined) {
        material = Array.isArray(mesh.material)
          ? mesh.material[0]
          : mesh.material;
      }
      const clone: THREE.BufferGeometry = mesh.geometry.clone();
      clones.push(clone);
      const count: number = clone.getAttribute("position")!.count;
      clone.setAttribute(
        "automoviePart",
        new THREE.BufferAttribute(new Float32Array(count).fill(ordinal), 1),
      );
    });
    if (clones.length === 0 || material === undefined)
      throw new Error(`${owner} has no polygon parts matching its track order.`);
    const geometry: THREE.BufferGeometry | null = mergeGeometries(
      clones,
      false,
    );
    if (geometry === null)
      throw new Error(`${owner} could not merge polygon parts for instancing.`);
    merged = geometry;
  } catch (error) {
    reportSceneRetirement(
      [
        ...clones.map(
          (geometry: THREE.BufferGeometry): (() => void) =>
            (): void =>
              geometry.dispose(),
        ),
        ...(merged === undefined ? [] : [(): void => merged!.dispose()]),
      ],
      { error },
    );
    throw error;
  }
  reportSceneRetirement(
    clones.map(
      (geometry: THREE.BufferGeometry): (() => void) =>
        (): void =>
          geometry.dispose(),
    ),
  );
  return {
    geometry: merged,
    material,
    partCount: clones.length,
  };
}
