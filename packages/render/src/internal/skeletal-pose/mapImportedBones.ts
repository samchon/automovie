import { AutoMovieIngestJoints } from "@automovie/exchange";
import type * as THREE from "three";

/**
 * Map loaded glTF/VRM nodes onto the requested joints.
 *
 * Exact normalized joint names match directly; caller-supplied `jointOf` maps
 * convention aliases to requested slots without embedding rig-specific tables
 * in render. The first requested slot for a normalized name and the first
 * loaded node for each slot win, so separate skins cannot replace the primary
 * rig accidentally. Cost is O(N + S) in scene nodes N and requested slots S.
 */
export function mapImportedBones(
  object: THREE.Object3D,
  slots: readonly string[],
  jointOf: (name: string) => string | undefined = (): undefined => undefined,
): Map<string, THREE.Object3D> {
  const resolve: (name: string) => string | undefined =
    AutoMovieIngestJoints.resolver(slots, jointOf);
  const bones: Map<string, THREE.Object3D> = new Map();
  object.traverse((node: THREE.Object3D): void => {
    const slot: string | undefined = resolve(node.name);
    if (slot !== undefined && bones.has(slot) === false) bones.set(slot, node);
  });
  return bones;
}
