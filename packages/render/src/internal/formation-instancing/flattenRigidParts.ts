import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import type { IInstancedGeometry } from "./IInstancedGeometry";
import type { IRigidPartRanges } from "./IRigidPartRanges";
import type { IRigidPiece } from "./IRigidPiece";
import { bakeMorphShape } from "./bakeMorphShape";
import { dropLooseVertices } from "./dropLooseVertices";
import { floatTransformedAttributes } from "./floatTransformedAttributes";
import { listCycleRows } from "./listCycleRows";
import { listRigidPieces } from "./listRigidPieces";
import { matchGeometryLayouts } from "./matchGeometryLayouts";
import { readRigidPartRanges } from "./readRigidPartRanges";
import { reverseWinding } from "./reverseWinding";
import { trimDrawRange } from "./trimDrawRange";
import { writeCycleInfluences } from "./writeCycleInfluences";

/**
 * Clone the parts into world-rest geometry in their shared traversal order.
 * Each vertex names the rows of a baked cycle that carry it, its part or the
 * joints of its skin.
 *
 * Every member keeps the shape that the morph targets of a part give it now.
 *
 * A part that cannot be drawn as it is gives what it can, and one that does not
 * fit the others is left out. Each is named by an error beside the value, which
 * is null only where no part can be drawn. Normalize mixed colour and relief presence on owned clones.
 * Keep the original materials and leave all borrowed resources unchanged.
 * Intermediate clones retire after the merge or any failure, and a cleanup
 * failure also retires the untransferred merged geometry and keeps every
 * cause. Each array made here goes to a `BufferAttribute`, which owns it
 * without the copy `Float32BufferAttribute` makes, so the merge copies it
 * once.
 *
 * @param parts The meshes at rest, in traversal order.
 * @param owner The owner named in errors.
 * @param path The source collection path for diagnostics.
 * @param bindings The built model's original part identities, if available.
 * @returns The merged geometry and the material of each of its groups.
 */
export function flattenRigidParts(
  parts: readonly THREE.Mesh[],
  owner: string,
  path: string = "$input.parts",
  bindings?: ReadonlyMap<string, THREE.Object3D>,
): IAutoMovieResult<IInstancedGeometry, IAutoMovieConstraintError, IInstancedGeometry | null> {
  const errors: IAutoMovieConstraintError[] = [];
  function tell(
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
  const pieces: readonly IRigidPiece[] = parts.flatMap(
    (mesh, index): readonly IRigidPiece[] =>
      listRigidPieces(mesh, index, (field, value, reason, fix): void =>
        tell(`${path}[${index}].${field}`, value, `${owner} ${reason}`, fix),
      ),
  );
  if (parts.length === 0)
    tell(path, parts.length, `${owner} cannot be flattened for instancing.`,
      "Supply at least one rigid source mesh.");
  if (pieces.length === 0) return { success: false, value: null, errors };
  const geometries: THREE.BufferGeometry[] = [];
  let drawn: readonly IRigidPiece[] = pieces;
  let merged: THREE.BufferGeometry | undefined;
  const { joints }: { readonly joints: readonly (number | null)[] } = listCycleRows(parts);
  try {
    for (const { mesh, part, matrix, range, colorless } of pieces) {
      const flattened: THREE.BufferGeometry = mesh.geometry.clone();
      geometries.push(flattened);
      bakeMorphShape(flattened, mesh.morphTargetInfluences);
      if (colorless) flattened.deleteAttribute("color");
      if (range !== undefined) flattened.setDrawRange(range.start, range.count);
      // Trim before rewinding, so mirrored triples start at the range start.
      trimDrawRange(flattened);
      if (range !== undefined) dropLooseVertices(flattened);
      floatTransformedAttributes(flattened);
      flattened.applyMatrix4(matrix);
      // A mirroring world matrix reverses screen winding; three draws such a
      // mesh with frontFaceCW, which a baked instance no longer gets. Reverse
      // each triangle once on the owned clone so culling, faceDirection and
      // raycast facing match the unflattened mesh. Normals and tangents keep
      // the values three's vertex stage would produce for that mesh.
      if (matrix.determinant() < 0) reverseWinding(flattened);
      writeCycleInfluences(flattened, part, joints[part]!);
      flattened.setAttribute(
        "automoviePart",
        new THREE.BufferAttribute(
          new Float32Array(flattened.getAttribute("position").count).fill(part),
          1,
        ),
      );
    }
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
    const odd: ReadonlySet<number> = matchGeometryLayouts(geometries);
    drawn = pieces.filter((_, i): boolean => !odd.has(i));
    for (const part of new Set([...odd].map((i): number => pieces[i]!.part)))
      tell(`${path}[${part}].geometry.attributes`, Object.keys(parts[part]!.geometry.attributes),
        `${owner} has a source mesh whose vertices carry other attributes than those of most parts, and it is left out.`,
        "Use source geometry with matching vertex attribute layouts.");
    const geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > = mergeGeometries(
      geometries.filter((_, i): boolean => !odd.has(i)),
      true,
    );
    if (geometry !== null) merged = geometry;
    if (geometry === null)
      tell(path, parts.length, `${owner} cannot be flattened for instancing.`,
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
    : readRigidPartRanges(
        drawn.map(({ mesh }): THREE.Mesh => mesh),
        merged,
        bindings,
      );
  const value: IInstancedGeometry = {
    geometry: merged,
    materials: drawn.map(({ material }): THREE.Material => material),
    ...(ranges === undefined ? {} : { parts: ranges }),
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
