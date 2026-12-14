import {
  AutoMovieCoreImplicitSkinning,
  AutoMovieCoreKinematics,
  AutoMovieCoreSkinning,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import * as THREE from "three";

import type { IPreparedMeshBuffers } from "../scene-assembly/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../scene-assembly/readPreparedMeshBuffers";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactBinding } from "./IContactBinding";
import type { IContactMesh } from "./IContactMesh";
import type { IContactRestUpdate } from "./IContactRestUpdate";
import type { IPreparedRenderContact } from "./IPreparedRenderContact";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createContactGeometry } from "./createContactGeometry";

const EMPTY_INT32: Int32Array = new Int32Array(0);

/**
 * Bind one field projector to the original mesh and index each occurrence
 * of its vertices across the pieces, including duplicates at shared seams.
 */
export function prepareRenderContact(
  source: IAutoMovieMesh,
  skeleton: IAutoMovieSkeleton,
  geometries: readonly THREE.BufferGeometry[],
): IPreparedRenderContact {
  const rest: readonly IAutoMovieResolvedBone[] =
    AutoMovieCoreKinematics.prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    });
  const buffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(source);
  const sourcePositions: Float32Array | readonly number[] =
    buffers?.positions ?? source.positions;
  const sourceNormals: Float32Array | readonly number[] | null =
    buffers?.normals !== undefined ? buffers.normals : source.normals;
  const sourceIndices: Uint16Array | Uint32Array | readonly number[] | null =
    buffers?.indices !== undefined ? buffers.indices : source.indices;
  // Pass an explicit shallow typed-array view to core contact preparation so
  // decoded human skins never fire lazy `number[]` boxing getters (#5148).
  let contactSource: IAutoMovieMesh =
    buffers === undefined
      ? source
      : ({
          positions: sourcePositions,
          normals: sourceNormals,
          uvs: null,
          indices: sourceIndices,
          skin: source.skin,
          ...(source.partSkin === undefined ? {} : { partSkin: source.partSkin }),
          ...(source.targets === undefined ? {} : { targets: source.targets }),
          ...(source.contact === undefined ? {} : { contact: source.contact }),
          ...(source.physicalVertices === undefined
            ? {}
            : { physicalVertices: source.physicalVertices }),
        } as unknown as IAutoMovieMesh);
  // The projector subtracts the morph contribution before the shader adds
  // it back. Both operations must use the same RGBA16F normal deltas.
  if (source.skin?.strain !== undefined && source.targets?.some(
    (target: IAutoMovieMeshMorphTarget): boolean => target.normals !== null,
  )) {
    contactSource = {
      ...contactSource,
      targets: source.targets.map((target: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget =>
        target.normals === null ? target : {
          ...target,
          normals: Float32Array.from(target.normals, (value: number): number =>
            THREE.DataUtils.fromHalfFloat(THREE.DataUtils.toHalfFloat(value))),
        }),
    };
  }
  const factory: AutoMovieCoreImplicitSkinning.IMeshContact =
    AutoMovieCoreImplicitSkinning.prepareMeshContact(
      contactSource,
      rest,
      skeleton.helpers,
    );
  const targets: readonly IAutoMovieMeshMorphTarget[] = source.targets ?? [];
  const starts: number[] = [];
  let count: number = 0;
  for (const geometry of geometries) {
    starts.push(count);
    count += geometry.getAttribute("position").count;
  }
  const first: Int32Array = new Int32Array(sourcePositions.length / 3).fill(
    -1,
  );
  const next: Int32Array = new Int32Array(count);
  const piece: Int32Array = new Int32Array(count);
  geometries.forEach((geometry: THREE.BufferGeometry, part: number): void => {
    const indices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;
    const size: number = geometry.getAttribute("position").count;
    for (let i: number = 0; i < size; ++i) {
      const v: number = indices?.[i] ?? i;
      const at: number = starts[part]! + i;
      next[at] = first[v]!;
      first[v] = at;
      piece[at] = part;
    }
  });
  return bind;

  function bind(
    meshes: readonly PosedSkinnedMesh[],
    owned?: THREE.BufferGeometry[],
  ): IContactRestUpdate {
    const read: ReturnType<
      typeof AutoMovieCoreSkinning.prepareMorphTargetWeights
    > = AutoMovieCoreSkinning.prepareMorphTargetWeights(targets);
    const slots: [number[], number[], number[]][] = [];
    // Each split piece owns a local list of influences. Expressions write
    // the same weight to every copy. Read one occurrence per source target.
    const expressions: [number[], number, number][] = [];
    const found: Set<number> = new Set();
    for (const mesh of meshes) {
      (mesh as IContactMesh)[CONTACT_BINDING] = null;
      const weights: number[] | undefined = mesh.morphTargetInfluences;
      if (weights === undefined) continue;
      const local: number[] = [];
      const full: number[] = [];
      const sources: readonly number[] | undefined =
        mesh.geometry.userData.automovieSourceTargets;
      for (let index: number = 0; index < weights.length; ++index) {
        const i: number = sources?.[index] ?? index;
        const target: IAutoMovieMeshMorphTarget = targets[i]!;
        if (target.driver === null || target.driver === undefined) {
          if (!found.has(i)) {
            expressions.push([weights, index, i]);
            found.add(i);
          }
          continue;
        }
        local.push(index);
        full.push(i);
      }
      if (local.length !== 0) slots.push([weights, local, full]);
    }
    let previous: Int32Array = EMPTY_INT32;
    let shaded: Int32Array | undefined;
    const normals: Float64Array | undefined =
      source.skin?.strain !== undefined && sourceNormals !== null
        ? new Float64Array(sourcePositions.length)
        : undefined;
    // Rest write bases start at the authored shape; a rest-shape update copies
    // into instance-owned reusable buffers so mutating caller scratch arrays
    // never corrupts future contact restores, while the prepared factory keeps
    // measuring the bake it was built from (#5154).
    let restPositions: ArrayLike<number> = sourcePositions;
    let restNormals: ArrayLike<number> | null = sourceNormals;
    let ownedRestPositions: Float64Array | null = null;
    let ownedRestNormals: Float64Array | null = null;
    const dirty: Set<THREE.BufferAttribute> = new Set();
    (meshes[0]! as IContactMesh)[CONTACT_BINDING] = instantiate;

    function instantiate(
      axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    ): ReturnType<IContactBinding> {
      const project: AutoMovieCoreImplicitSkinning.IProjectMeshContact =
        factory.instantiate(axes);
      return (
        pose: IAutoMoviePose,
        resolved: readonly IAutoMovieResolvedBone[],
        onContact?: Parameters<ReturnType<IContactBinding>>[2],
      ): void => {
        const driven: (number | undefined)[] = read(pose);
        for (const [influences, local, full] of slots)
          for (let i: number = 0; i < local.length; ++i)
            influences[local[i]!] = driven[full[i]!] ?? 0;
        // Strain acts on the driven skin. Contact and normal reconstruction
        // also need the authored shapes, when they visit this part.
        function resolvedWeights(): (number | undefined)[] {
          const complete: (number | undefined)[] = driven.slice();
          for (const [weights, local, source] of expressions)
            complete[source] = weights[local];
          return complete;
        }
        const start: number = onContact === undefined ? 0 : performance.now();
        const {
          regions,
          vertices,
          positions,
          normalVertices,
        }: AutoMovieCoreImplicitSkinning.IDisplacement = project(
          resolved,
          driven,
          pose.helpers,
          normals,
          expressions.length === 0 ? undefined : resolvedWeights,
        );
        if (previous.length !== 0 || vertices.length !== 0) {
          write(previous, "position", restPositions);
          if (shaded && restNormals !== null) write(shaded, "normal", restNormals);
          write(vertices, "position", restPositions, positions);
          if (normalVertices) write(normalVertices, "normal", normals!);
          shaded = normalVertices;
          previous = vertices;
          for (const buffer of dirty) buffer.needsUpdate = true;
          dirty.clear();
        }
        onContact?.(performance.now() - start, regions, vertices.length);
      };
    }

    return (
      positions: ArrayLike<number>,
      normalsUpdate: ArrayLike<number> | null,
    ): void => {
      if (
        ownedRestPositions === null ||
        ownedRestPositions.length !== positions.length
      )
        ownedRestPositions = new Float64Array(positions.length);
      ownedRestPositions.set(positions);
      restPositions = ownedRestPositions;
      if (normalsUpdate !== null) {
        if (
          ownedRestNormals === null ||
          ownedRestNormals.length !== normalsUpdate.length
        )
          ownedRestNormals = new Float64Array(normalsUpdate.length);
        ownedRestNormals.set(normalsUpdate);
        restNormals = ownedRestNormals;
      }
      // `writeRestShapeGeometry` overwrote every vertex with the new rest
      // positions and normals, clearing any active contact offsets in place.
      previous = EMPTY_INT32;
      shaded = undefined;
    };

    function write(
      vertices: Int32Array,
      name: "position" | "normal",
      values: ArrayLike<number>,
      delta?: Float64Array,
    ): void {
      for (let i: number = 0; i < vertices.length; ++i) {
        const v: number = vertices[i]!;
        for (let at: number = first[v]!; at !== -1; at = next[at]!) {
          const region: number = piece[at]!;
          const mesh: PosedSkinnedMesh = meshes[region]!;
          if (owned !== undefined && mesh.geometry === geometries[region]) {
            mesh.geometry = createContactGeometry(mesh.geometry, normals !== undefined);
            owned.push(mesh.geometry);
          }
          const attribute: THREE.BufferAttribute =
            mesh.geometry.getAttribute(name) as THREE.BufferAttribute;
          const local: number = at - starts[region]!;
          attribute.setXYZ(
            local,
            values[3 * v]! + (delta?.[3 * i] ?? 0),
            values[3 * v + 1]! + (delta?.[3 * i + 1] ?? 0),
            values[3 * v + 2]! + (delta?.[3 * i + 2] ?? 0),
          );
          mark(attribute, local);
        }
      }
    }

    function mark(attribute: THREE.BufferAttribute, local: number): void {
      dirty.add(attribute);
      // Keep changes pending across poses when the piece has been culled.
      const range:
        | THREE.BufferAttribute["updateRanges"][number]
        | undefined = attribute.updateRanges[0];
      if (range === undefined) attribute.addUpdateRange(3 * local, 3);
      else {
        const end: number = Math.max(range.start + range.count, 3 * local + 3);
        range.start = Math.min(range.start, 3 * local);
        range.count = end - range.start;
      }
    }
  }
}
