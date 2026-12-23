import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMaterial } from "../three-kinds/isMaterial";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IInstancedGeometry } from "./IInstancedGeometry";
import type { IRigidPartRanges } from "./IRigidPartRanges";
import { floatTransformedAttributes } from "./floatTransformedAttributes";
import { readRigidPartRanges } from "./readRigidPartRanges";
import { reverseWinding } from "./reverseWinding";
import { trimDrawRange } from "./trimDrawRange";

/**
 * Clone rigid parts into world-rest geometry in their shared traversal order.
 *
 * Refuse nested batches, skin, morph and multi-material sources before
 * merging. Normalize mixed colour and relief presence on owned clones.
 * Keep the original materials and leave all borrowed resources unchanged.
 * Intermediate clones retire after the merge or any refusal, and a cleanup
 * refusal also retires the untransferred merged geometry and keeps every
 * cause. Each array made here goes to a `BufferAttribute`, which owns it
 * without the copy `Float32BufferAttribute` makes, so the merge copies it
 * once.
 *
 * @param parts The rigid meshes, in traversal order.
 * @param owner The owner named in refusals.
 * @param path The source collection path for diagnostics.
 * @param bindings The built model's original part identities, if available.
 * @returns The merged geometry and the part materials.
 */
export function flattenRigidParts(
  parts: readonly THREE.Mesh[],
  owner: string,
  path: string = "$input.parts",
  bindings?: ReadonlyMap<string, THREE.Object3D>,
): IAutoMovieResult<IInstancedGeometry, IAutoMovieConstraintError, null> {
  const errors: IAutoMovieConstraintError[] = [];
  function refusal(
    path: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    errors.push({
      domain: "constraint",
      kind: "type",
      severity: "error",
      path,
      value,
      expected: "A compatible rigid mesh representation",
      reason,
      fix,
    });
  }
  for (const [index, mesh] of parts.entries()) {
    const part: string = `${path}[${index}]`;
    if (isInstancedMesh(mesh) || isBatchedMesh(mesh))
      refusal(`${part}.geometry`, mesh.name, `${owner} contains a nested batch whose placements cannot be flattened as one mesh.`,
        "Supply ordinary rigid parts or keep each placement in the outer batch.");
    if (isSkinnedMesh(mesh))
      refusal(`${part}.skin`, mesh.name, `${owner} has a skinned source mesh.`,
        "Choose a fixed-pose rigid model for this instanced tier.");
    if (
      Object.values(mesh.geometry.morphAttributes).some(
        (attributes): boolean => attributes.length > 0,
      ) ||
      readSparseMorphLayout(mesh.geometry) !== undefined
    )
      refusal(`${part}.geometry.morphAttributes`, mesh.name, `${owner} has morph-target source geometry.`,
        "Bake the mesh shape before using it as a rigid instance.");
    if (!isMaterial(mesh.material))
      refusal(`${part}.material`, mesh.material.length, `${owner} has a multi-material source mesh.`,
        "Split the mesh into rigid parts with one material each.");
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined = mesh.geometry.getAttribute(
      "position",
    );
    const color: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined = mesh.geometry.getAttribute(
      "color",
    );
    if (position === undefined)
      refusal(`${part}.geometry.position`, mesh.name,
        `${owner} has a source mesh with no vertex positions.`,
        "Supply a rigid source mesh with its vertex positions.");
    if (color !== undefined && ((color.itemSize !== 3 &&
      color.itemSize !== 4) ||
      (position !== undefined && color.count !== position.count)))
      refusal(`${part}.geometry.color`, { components: color.itemSize, vertices: color.count },
        `${owner} needs one RGB or RGBA colour per vertex.`,
        "Supply RGB or RGBA colours for every vertex in the source geometry.");
  }
  if (parts.length === 0)
    refusal(path, parts.length, `${owner} cannot be flattened for instancing.`,
      "Supply at least one rigid source mesh.");
  if (errors.length !== 0) return { success: false, value: null, errors };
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
        const flattened: THREE.BufferGeometry<
          THREE.NormalBufferAttributes,
          THREE.BufferGeometryEventMap
        > = mesh.geometry.clone();
        geometries.push(flattened);
        // Trim before rewinding, so mirrored triples start at the range start.
        trimDrawRange(flattened);
        floatTransformedAttributes(flattened);
        flattened.applyMatrix4(mesh.matrixWorld);
        // A mirroring world matrix reverses screen winding; three draws such a
        // mesh with frontFaceCW, which a baked instance no longer gets. Reverse
        // each triangle once on the owned clone so culling, faceDirection and
        // raycast facing match the unflattened mesh. Normals and tangents keep
        // the values three's vertex stage would produce for that mesh.
        if (mesh.matrixWorld.determinant() < 0) reverseWinding(flattened);
        flattened.setAttribute(
          "automoviePart",
          new THREE.BufferAttribute(
            new Float32Array(flattened.getAttribute("position")!.count).fill(
              index,
            ),
            1,
          ),
        );
        materials.push(mesh.material as THREE.Material);
      },
    );
    // Mixed colour presence has a defined identity across all materials.
    // Normalize imported integer/interleaved RGB(A) to one Float32 layout and
    // fill bare vertices (and RGB alpha) with one. Only owned clones are changed.
    let colorSize: number = 0;
    for (const geometry of geometries) {
      const color:
        | THREE.BufferAttribute<THREE.BufferAttributeEventMap>
        | THREE.InterleavedBufferAttribute = geometry.getAttribute("color");
      if (color === undefined) continue;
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
              // getX..getW decode half floats; getComponent returns raw words.
              values[vertex * colorSize + channel] =
                channel === 0
                  ? color.getX(vertex)
                  : channel === 1
                    ? color.getY(vertex)
                    : channel === 2
                      ? color.getZ(vertex)
                      : color.getW(vertex);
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
    if (geometry === null)
      refusal(path, parts.length, `${owner} cannot be flattened for instancing.`,
        "Use source geometry with matching vertex attribute layouts.");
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
    reportSceneRetirement(
      merged === undefined ? [] : [(): void => merged!.dispose()],
      {
        error,
      },
    );
    throw error;
  }
  if (merged === undefined) return { success: false, value: null, errors };
  const ranges: IRigidPartRanges | undefined = bindings === undefined
    ? undefined
    : readRigidPartRanges(parts, merged, bindings);
  return {
    success: true,
    value: {
      geometry: merged,
      materials,
      ...(ranges === undefined ? {} : { parts: ranges }),
    },
  };
}
