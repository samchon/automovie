import * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IRedrawnShape } from "./IRedrawnShape";

/** The shape that each mesh had before it was drawn anew. A mesh that is bound again reads it from here. */
const RESTS: ISymbolSlot<THREE.Mesh, THREE.BufferGeometry> =
  createSymbolSlot("automovieRedrawnShapeRest");

/** Give a mesh a shape of its own that may change with every sample, and keep the one of its model unchanged. */
export function prepareRedrawnShape(
  mesh: THREE.Mesh,
  own?: (resource: IOwnedResource) => void,
): IRedrawnShape {
  const rest: THREE.BufferGeometry = RESTS.get(mesh) ?? mesh.geometry;
  if (mesh.geometry !== rest) mesh.geometry.dispose();
  RESTS.set(mesh, rest);
  mesh.geometry = new THREE.BufferGeometry();
  own?.({ dispose: (): void => mesh.geometry.dispose() });
  function show(geometry: THREE.BufferGeometry): void {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
  /** The geometry that `draw` writes into, and how many vertices and corners it can hold. */
  let drawn: THREE.BufferGeometry | null = null;
  let vertices: number = 0;
  let corners: number = 0;
  return {
    rest,
    show,
    draw: (positions, normals, index): void => {
      const points: number = positions.length / 3;
      const joins: number = index?.length ?? 0;
      // A shape that fits is written into the buffers of the largest one before it.
      if (
        drawn !== mesh.geometry ||
        points > vertices ||
        joins > corners ||
        (points !== 0 && (drawn.index === null) !== (index === undefined))
      ) {
        vertices = Math.max(vertices, points);
        corners = Math.max(corners, joins);
        drawn = new THREE.BufferGeometry();
        for (const name of ["position", "normal"])
          drawn.setAttribute(
            name,
            new THREE.BufferAttribute(new Float32Array(3 * vertices), 3)
              .setUsage(THREE.DynamicDrawUsage),
          );
        if (index !== undefined && corners !== 0)
          drawn.setIndex(
            new THREE.BufferAttribute(
              vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners),
              1,
            ).setUsage(THREE.DynamicDrawUsage),
          );
        show(drawn);
      }
      const write = (
        attribute: THREE.BufferAttribute,
        values: ArrayLike<number>,
      ): void => {
        (attribute.array as Float32Array).set(values);
        // Count only this shape, so that no reader meets an earlier one.
        Object.assign(attribute, { count: values.length / attribute.itemSize });
        attribute.needsUpdate = true;
      };
      write(drawn.getAttribute("position") as THREE.BufferAttribute, positions);
      write(drawn.getAttribute("normal") as THREE.BufferAttribute, normals);
      if (drawn.index !== null) write(drawn.index, index ?? []);
      drawn.setDrawRange(0, drawn.index === null ? points : joins);
      drawn.boundingBox = null;
      drawn.computeBoundingSphere();
    },
  };
}
