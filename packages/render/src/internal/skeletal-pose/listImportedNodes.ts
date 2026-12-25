import type * as THREE from "three";

import type { IAutoMovieRenderImportedNode } from "../../scene/mesh/IAutoMovieRenderImportedNode";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Every node of an imported object under a path of its own, a parent before its
 * children.
 *
 * @reference Khronos Group, glTF 2.0 Specification, section 3.2, "Indices and
 *   Names": names are optional and need not be unique.
 */
export function listImportedNodes(
  root: THREE.Object3D,
  nodeOf?: (object: THREE.Object3D) => number | undefined,
): Map<string, IAutoMovieRenderImportedNode> {
  const nodes: Map<string, IAutoMovieRenderImportedNode> = new Map();
  function visit(object: THREE.Object3D, parent: string | null): void {
    const plain: string = `${parent === null ? "" : `${parent}/`}${object.name === "" ? "node" : object.name}`;
    let path: string = plain;
    for (let count: number = 2; nodes.has(path); ++count)
      path = `${plain}~${count}`;
    nodes.set(path, {
      object,
      parent,
      index: nodeOf?.(object) ?? null,
      rest: {
        translation: {
          x: object.position.x,
          y: object.position.y,
          z: object.position.z,
        },
        rotation: {
          x: object.quaternion.x,
          y: object.quaternion.y,
          z: object.quaternion.z,
          w: object.quaternion.w,
        },
        scale: { x: object.scale.x, y: object.scale.y, z: object.scale.z },
      },
      materials: isMesh(object)
        ? [object.material].flat().map(
            (material: THREE.Material): string => material.name,
          )
        : null,
    });
    for (const child of object.children) visit(child, path);
  }
  visit(root, null);
  return nodes;
}
