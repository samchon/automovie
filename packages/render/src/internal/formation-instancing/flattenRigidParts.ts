import { mergeGeometries } from "#three-addon/utils/BufferGeometryUtils";
import * as THREE from "three";

import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { isMaterial } from "../three-kinds/isMaterial";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IInstancedGeometry } from "./IInstancedGeometry";

/**
 * Clone rigid parts into world-rest geometry in their shared traversal order.
 *
 * Skin, morph and multi-material sources are refused before merging. Mixed
 * colour and relief presence is normalized on the owned clones, which keep the
 * original material objects; no source buffer or material changes.
 * Intermediate clones retire after the merge or any refusal, and a cleanup
 * refusal also retires the untransferred merged geometry and keeps every
 * cause. Each array made here goes to a `BufferAttribute`, which owns it
 * without the copy `Float32BufferAttribute` makes, so the merge copies it
 * once.
 *
 * @param parts The rigid meshes, in traversal order.
 * @param owner The owner named in refusals.
 * @returns The merged geometry and the part materials.
 */
export function flattenRigidParts(
  parts: readonly THREE.Mesh[],
  owner: string,
): IInstancedGeometry {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  let merged: THREE.BufferGeometry | undefined;
  try {
    parts.forEach(
      (
        mesh: THREE.Mesh<
          THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          >,
          | THREE.Material<THREE.MaterialEventMap>
          | THREE.Material<THREE.MaterialEventMap>[],
          THREE.Object3DEventMap
        >,
        index: number,
      ): void => {
        if (isSkinnedMesh(mesh))
          throw new Error(`${owner} has a skinned source mesh.`);
        if (
          Object.values(mesh.geometry.morphAttributes).some(
            (
              attributes: (
                | THREE.InterleavedBufferAttribute
                | THREE.BufferAttribute<THREE.BufferAttributeEventMap>
              )[],
            ): boolean => attributes.length > 0,
          )
        )
          throw new Error(`${owner} has morph-target source geometry.`);
        if (!isMaterial(mesh.material))
          throw new Error(`${owner} has a multi-material source mesh.`);
        const flattened: THREE.BufferGeometry<
          THREE.NormalBufferAttributes,
          THREE.BufferGeometryEventMap
        > = mesh.geometry.clone();
        geometries.push(flattened);
        flattened.applyMatrix4(mesh.matrixWorld);
        flattened.setAttribute(
          "automoviePart",
          new THREE.BufferAttribute(
            new Float32Array(flattened.getAttribute("position")!.count).fill(
              index,
            ),
            1,
          ),
        );
        materials.push(mesh.material);
      },
    );
    // Mixed colour presence has a defined identity, unlike a missing UV layout.
    // Normalize imported integer/interleaved RGB(A) to one Float32 layout and
    // fill bare vertices (and RGB alpha) with one. Only owned clones are changed.
    let colorSize: number = 0;
    for (const geometry of geometries) {
      const color:
        | THREE.BufferAttribute<THREE.BufferAttributeEventMap>
        | THREE.InterleavedBufferAttribute = geometry.getAttribute("color");
      if (color === undefined) continue;
      if (
        (color.itemSize !== 3 && color.itemSize !== 4) ||
        color.count !== geometry.getAttribute("position").count
      )
        throw new Error(`${owner} needs one RGB or RGBA colour per vertex.`);
      colorSize = Math.max(colorSize, color.itemSize);
    }
    if (colorSize !== 0)
      for (const geometry of geometries) {
        const color:
          | THREE.BufferAttribute<THREE.BufferAttributeEventMap>
          | THREE.InterleavedBufferAttribute = geometry.getAttribute("color");
        const count: number = geometry.getAttribute("position").count;
        const values: Float32Array<ArrayBuffer> = new Float32Array(
          count * colorSize,
        ).fill(1);
        if (color !== undefined)
          for (let vertex: number = 0; vertex < count; ++vertex)
            for (let channel: number = 0; channel < color.itemSize; ++channel)
              values[vertex * colorSize + channel] = color.getComponent(
                vertex,
                channel,
              );
        geometry.setAttribute(
          "color",
          new THREE.BufferAttribute(values, colorSize),
        );
      }
    // relief weights likewise: a bare vertex's is one, its material not reading it
    if (
      geometries.some(
        (
          geometry: THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          >,
        ): boolean => geometry.hasAttribute("reliefWeight"),
      )
    )
      for (const geometry of geometries)
        if (!geometry.hasAttribute("reliefWeight"))
          geometry.setAttribute(
            "reliefWeight",
            new THREE.BufferAttribute(
              new Float32Array(geometry.getAttribute("position").count).fill(1),
              1,
            ),
          );
    if (geometries.length === 0 || materials.length === 0)
      throw new Error(`${owner} cannot be flattened for instancing.`);
    const geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > = mergeGeometries(geometries, true);
    if (geometry !== null) merged = geometry;
    if (geometry === null)
      throw new Error(`${owner} cannot be flattened for instancing.`);
  } catch (error) {
    reportSceneRetirement(
      [
        ...geometries.map(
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
  try {
    reportSceneRetirement(
      geometries.map(
        (geometry: THREE.BufferGeometry): (() => void) =>
          (): void =>
            geometry.dispose(),
      ),
    );
  } catch (error) {
    reportSceneRetirement([(): void => merged!.dispose()], {
      error,
    });
    throw error;
  }
  return { geometry: merged!, materials };
}
