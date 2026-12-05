import { mergeGeometries } from "#three-addon/utils/BufferGeometryUtils";
import * as THREE from "three";

import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieInstancedGeometry } from "./IAutoMovieInstancedGeometry";

/*
 * Clone rigid parts into world-rest geometry in their shared traversal order.
 * Reject skin, morph and multi-material sources before merging; normalize mixed
 * colour and relief presence on the owned clones while retaining the original
 * material objects. No source buffers or materials are mutated. Intermediate
 * clones retire after the merge or any refusal; a cleanup refusal also retires
 * the untransferred merged geometry and preserves all causes.
 */

export function flattenRigidParts(
  parts: readonly THREE.Mesh[],
  owner: string,
): IAutoMovieInstancedGeometry {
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
        if (AutoMovieRenderThreeKind.isSkinnedMesh(mesh))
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
        if (!AutoMovieRenderThreeKind.isMaterial(mesh.material))
          throw new Error(`${owner} has a multi-material source mesh.`);
        const flattened: THREE.BufferGeometry<
          THREE.NormalBufferAttributes,
          THREE.BufferGeometryEventMap
        > = mesh.geometry.clone();
        geometries.push(flattened);
        flattened.applyMatrix4(mesh.matrixWorld);
        // The clone owns the new attribute array until the merge copies it.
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
    const geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > = mergeGeometries(geometries, true);
    if (geometry !== null) merged = geometry;
    if (geometry === null || materials.length === 0)
      throw new Error(`${owner} cannot be flattened for instancing.`);
  } catch (error) {
    AutoMovieRenderSceneResource.reportRetirement(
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
    AutoMovieRenderSceneResource.reportRetirement(
      geometries.map(
        (geometry: THREE.BufferGeometry): (() => void) =>
          (): void =>
            geometry.dispose(),
      ),
    );
  } catch (error) {
    AutoMovieRenderSceneResource.reportRetirement(
      [(): void => merged!.dispose()],
      {
        error,
      },
    );
    throw error;
  }
  return { geometry: merged!, materials };
}
