import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";
import type { IContactTargetTable } from "./IContactTargetTable";

/**
 * Copy-on-write update of one instance's contact/strain morph target table
 * from validated `applyShape.morphDeltas` (#5154).
 *
 * On first call, builds each target's compact support `Uint32Array` from
 * the unquantized `rawTemplateTargets` (matching `buildSparseMorphLayout`'s
 * pre-quantization nonzero admission so vertices whose template normal delta
 * underflows `RGBA16F` half-float keep their slot in sync with the GPU CSR
 * table). Initial and updated strain normal deltas are quantized through
 * `RGBA16F` half-float round-trip (`three.js` `7817146e9`
 * `DataUtils.toHalfFloat`/`fromHalfFloat`) so CPU normal subtraction matches
 * GPU shader addition bit-for-bit, while sparse updates zero omitted support
 * vertices and omitted `delta.normals` preserve existing normal deltas. A
 * target's support grows by the vertices that a delta begins to move, and never
 * shrinks.
 */
export function updateContactTargetTable(
  existing: IContactTargetTable | null,
  rawTemplateTargets: readonly IAutoMovieMeshMorphTarget[],
  vertexCount: number,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  quantizeNormals: boolean,
): IContactTargetTable {
  const table: IContactTargetTable =
    existing ??
    createContactTargetTable(rawTemplateTargets, vertexCount, quantizeNormals);
  const { targets, indexByName, vertexToOffset }: IContactTargetTable = table;

  for (let d: number = 0; d < deltas.length; ++d) {
    const delta: IAutoMovieRenderShapeMorphDelta = deltas[d]!;
    const slot: number | undefined = indexByName.get(delta.name);
    if (slot === undefined) continue;
    const target: IAutoMovieMeshMorphTarget = widenContactTarget(
      targets[slot]!,
      delta,
      vertexToOffset,
    );
    targets[slot] = target;
    const support: Uint32Array = target.indices as Uint32Array;
    const supportCount: number = support.length;
    if (supportCount === 0) continue;

    const dstPos: Float32Array = target.positions as Float32Array;
    const dstNorm: Float32Array | null = target.normals as Float32Array | null;
    const srcPos: ArrayLike<number> = delta.positions;
    const srcNorm: ArrayLike<number> | null = delta.normals ?? null;
    const writeNorm: boolean = srcNorm !== null && dstNorm !== null;
    const indices: ArrayLike<number> | null = delta.indices ?? null;

    if (indices === null) {
      if (writeNorm) {
        if (quantizeNormals) {
          for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
            const src: number = 3 * support[k]!;
            dstPos[dst] = srcPos[src]!;
            dstPos[dst + 1] = srcPos[src + 1]!;
            dstPos[dst + 2] = srcPos[src + 2]!;
            dstNorm![dst] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(srcNorm![src]!),
            );
            dstNorm![dst + 1] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(srcNorm![src + 1]!),
            );
            dstNorm![dst + 2] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(srcNorm![src + 2]!),
            );
          }
        } else {
          for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
            const src: number = 3 * support[k]!;
            dstPos[dst] = srcPos[src]!;
            dstPos[dst + 1] = srcPos[src + 1]!;
            dstPos[dst + 2] = srcPos[src + 2]!;
            dstNorm![dst] = srcNorm![src]!;
            dstNorm![dst + 1] = srcNorm![src + 1]!;
            dstNorm![dst + 2] = srcNorm![src + 2]!;
          }
        }
      } else {
        for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
          const src: number = 3 * support[k]!;
          dstPos[dst] = srcPos[src]!;
          dstPos[dst + 1] = srcPos[src + 1]!;
          dstPos[dst + 2] = srcPos[src + 2]!;
        }
      }
    } else {
      for (let i: number = 0; i < indices.length; ++i)
        vertexToOffset[indices[i]!] = 3 * i;

      if (writeNorm) {
        if (quantizeNormals) {
          for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
            const src: number = vertexToOffset[support[k]!]!;
            if (src < 0) {
              dstPos[dst] = 0;
              dstPos[dst + 1] = 0;
              dstPos[dst + 2] = 0;
              dstNorm![dst] = 0;
              dstNorm![dst + 1] = 0;
              dstNorm![dst + 2] = 0;
            } else {
              dstPos[dst] = srcPos[src]!;
              dstPos[dst + 1] = srcPos[src + 1]!;
              dstPos[dst + 2] = srcPos[src + 2]!;
              dstNorm![dst] = THREE.DataUtils.fromHalfFloat(
                THREE.DataUtils.toHalfFloat(srcNorm![src]!),
              );
              dstNorm![dst + 1] = THREE.DataUtils.fromHalfFloat(
                THREE.DataUtils.toHalfFloat(srcNorm![src + 1]!),
              );
              dstNorm![dst + 2] = THREE.DataUtils.fromHalfFloat(
                THREE.DataUtils.toHalfFloat(srcNorm![src + 2]!),
              );
            }
          }
        } else {
          for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
            const src: number = vertexToOffset[support[k]!]!;
            if (src < 0) {
              dstPos[dst] = 0;
              dstPos[dst + 1] = 0;
              dstPos[dst + 2] = 0;
              dstNorm![dst] = 0;
              dstNorm![dst + 1] = 0;
              dstNorm![dst + 2] = 0;
            } else {
              dstPos[dst] = srcPos[src]!;
              dstPos[dst + 1] = srcPos[src + 1]!;
              dstPos[dst + 2] = srcPos[src + 2]!;
              dstNorm![dst] = srcNorm![src]!;
              dstNorm![dst + 1] = srcNorm![src + 1]!;
              dstNorm![dst + 2] = srcNorm![src + 2]!;
            }
          }
        }
      } else {
        for (let k: number = 0; k < supportCount; ++k) {
            const dst: number = 3 * k;
          const src: number = vertexToOffset[support[k]!]!;
          if (src < 0) {
            dstPos[dst] = 0;
            dstPos[dst + 1] = 0;
            dstPos[dst + 2] = 0;
          } else {
            dstPos[dst] = srcPos[src]!;
            dstPos[dst + 1] = srcPos[src + 1]!;
            dstPos[dst + 2] = srcPos[src + 2]!;
          }
        }
      }

      for (let i: number = 0; i < indices.length; ++i)
        vertexToOffset[indices[i]!] = -1;
    }
  }

  return table;
}

/**
 * The target with room for every vertex that a delta moves: itself, or a copy
 * whose added vertices have zero deltas.
 *
 * @param slots A scratch of `-1` per vertex, given back as it was.
 */
function widenContactTarget(
  target: IAutoMovieMeshMorphTarget,
  delta: IAutoMovieRenderShapeMorphDelta,
  slots: Int32Array,
): IAutoMovieMeshMorphTarget {
  const support: Uint32Array = target.indices as Uint32Array;
  const indices: ArrayLike<number> | null = delta.indices ?? null;
  const normals: ArrayLike<number> | null = delta.normals ?? null;
  for (let k: number = 0; k < support.length; ++k) slots[support[k]!] = k;
  const added: number[] = [];
  let shades: boolean = false;
  for (let k: number = 0; k < delta.positions.length / 3; ++k) {
    const o: number = 3 * k;
    const turns: boolean = normals !== null && isNonzero(normals, o);
    if (turns) shades = true;
    const v: number = indices === null ? k : indices[k]!;
    if (slots[v] === -1 && (turns || isNonzero(delta.positions, o))) {
      slots[v] = 0;
      added.push(v);
    }
  }
  for (let k: number = 0; k < support.length; ++k) slots[support[k]!] = -1;
  for (const v of added) slots[v] = -1;
  if (added.length === 0 && (target.normals !== null || !shades)) return target;

  const grown: Uint32Array = new Uint32Array(support.length + added.length);
  grown.set(support);
  grown.set(added, support.length);
  grown.sort();
  const positions: Float32Array = new Float32Array(3 * grown.length);
  const turned: Float32Array | null =
    target.normals === null && !shades
      ? null
      : new Float32Array(3 * grown.length);
  for (let k: number = 0; k < grown.length; ++k) slots[grown[k]!] = 3 * k;
  for (let k: number = 0; k < support.length; ++k)
    for (let axis: number = 0; axis < 3; ++axis) {
      const to: number = slots[support[k]!]! + axis;
      positions[to] = target.positions[3 * k + axis]!;
      if (turned !== null && target.normals !== null)
        turned[to] = target.normals[3 * k + axis]!;
    }
  for (let k: number = 0; k < grown.length; ++k) slots[grown[k]!] = -1;
  return { ...target, indices: grown, positions, normals: turned };
}

function isNonzero(values: ArrayLike<number>, offset: number): boolean {
  return (
    values[offset] !== 0 || values[offset + 1] !== 0 || values[offset + 2] !== 0
  );
}

function createContactTargetTable(
  rawTemplateTargets: readonly IAutoMovieMeshMorphTarget[],
  vertexCount: number,
  quantizeNormals: boolean,
): IContactTargetTable {
  const indexByName: Map<string, number> = new Map();
  const targets: IAutoMovieMeshMorphTarget[] =
    new Array<IAutoMovieMeshMorphTarget>(rawTemplateTargets.length);

  for (let t: number = 0; t < rawTemplateTargets.length; ++t) {
    const src: IAutoMovieMeshMorphTarget = rawTemplateTargets[t]!;
    indexByName.set(src.name, t);
    const srcIndices: ArrayLike<number> | null = src.indices ?? null;
    const srcPos: ArrayLike<number> = src.positions;
    const srcNorm: ArrayLike<number> | null = src.normals;
    const count: number =
      srcIndices === null ? vertexCount : srcIndices.length;

    let activeCount: number = 0;
    for (let k: number = 0; k < count; ++k) {
      const o: number = 3 * k;
      if (
        srcPos[o] !== 0 ||
        srcPos[o + 1] !== 0 ||
        srcPos[o + 2] !== 0 ||
        (srcNorm !== null &&
          (srcNorm[o] !== 0 || srcNorm[o + 1] !== 0 || srcNorm[o + 2] !== 0))
      )
        activeCount += 1;
    }

    const support: Uint32Array = new Uint32Array(activeCount);
    const positions: Float32Array = new Float32Array(3 * activeCount);
    const normals: Float32Array | null =
      srcNorm === null ? null : new Float32Array(3 * activeCount);
    let at: number = 0;
    for (let k: number = 0; k < count; ++k) {
      const o: number = 3 * k;
      const px: number = srcPos[o]!;
      const py: number = srcPos[o + 1]!;
      const pz: number = srcPos[o + 2]!;
      const nx: number = srcNorm === null ? 0 : srcNorm[o]!;
      const ny: number = srcNorm === null ? 0 : srcNorm[o + 1]!;
      const nz: number = srcNorm === null ? 0 : srcNorm[o + 2]!;
      if (px !== 0 || py !== 0 || pz !== 0 || nx !== 0 || ny !== 0 || nz !== 0) {
        support[at] = srcIndices === null ? k : srcIndices[k]!;
        const dst: number = 3 * at;
        positions[dst] = px;
        positions[dst + 1] = py;
        positions[dst + 2] = pz;
        if (normals !== null) {
          if (quantizeNormals) {
            normals[dst] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(nx),
            );
            normals[dst + 1] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(ny),
            );
            normals[dst + 2] = THREE.DataUtils.fromHalfFloat(
              THREE.DataUtils.toHalfFloat(nz),
            );
          } else {
            normals[dst] = nx;
            normals[dst + 1] = ny;
            normals[dst + 2] = nz;
          }
        }
        at += 1;
      }
    }

    targets[t] = {
      name: src.name,
      ...(src.driver === undefined ? {} : { driver: src.driver }),
      indices: support,
      positions,
      normals,
    };
  }

  return {
    targets,
    indexByName,
    vertexToOffset: new Int32Array(vertexCount).fill(-1),
  };
}
