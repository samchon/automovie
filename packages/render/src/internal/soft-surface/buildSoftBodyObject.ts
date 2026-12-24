import type { IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import { isFloat32Array } from "../three-kinds/isFloat32Array";
import type { IBuildSoftBodyObjectProps } from "./IBuildSoftBodyObjectProps";
import { fillSoftBodyGeometry } from "./fillSoftBodyGeometry";
import { needsUint32Index } from "./needsUint32Index";
import { softBodyBoundingSphere } from "./softBodyBoundingSphere";
import { softBodyGeometryRetirement } from "./softBodyGeometryRetirement";

/**
 * Project one canonical Engine cloth surface into an owned Three mesh.
 * Positions, normals and UVs become Float32 attributes; installed SDK setIndex
 * chooses index representation. Engine drawn-panel bounds define the sphere and
 * null bounds hide a cord, while required userData.status preserves
 * solved/rest/derived/not-run/unsupported meaning. A supplied material is
 * borrowed, and a missing one is the neutral default with its fault. Compatible
 * buffers update in place; changed dimensions/index width transfer geometry
 * ownership and retire the prior geometry once. Failed retirement blocks
 * further updates and keeps its cause/owner for independent final close.
 * Current maintained consumers are the existing viewer units; no production
 * rendering route or native appearance is certified here.
 */
export function buildSoftBodyObject(
  props: IBuildSoftBodyObjectProps,
): IAutoMovieRenderSoftBodyObject {
  let geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  let retire: () => void = softBodyGeometryRetirement(geometry);
  let failedRetirement: (() => void) | undefined;
  let failure: IPrimaryFailure | undefined;
  let material: THREE.Material | undefined;
  const owned: boolean = props.material === undefined;
  let closed: boolean = false;
  const dispose: () => void = restoreSceneRenderModeOnce((): void => {
    closed = true;
    restoreRenderModeState([
      ...(failedRetirement === undefined ? [] : [failedRetirement]),
      retire,
      (): void => {
        if (owned && material !== undefined) material.dispose();
      },
    ]);
  });
  try {
    fillSoftBodyGeometry(geometry, props.surface);
    material =
      props.material ??
      createUnstatedMaterial(`The soft body "${props.surface.domain}"`);
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    mesh.name = `soft:${props.surface.domain}`;
    function metadata(
      frame: Parameters<IAutoMovieRenderSoftBodyObject["update"]>[0],
    ): void {
      mesh.visible = frame.surface.bounds !== null;
      mesh.userData.domain = frame.surface.domain;
      mesh.userData.step = frame.surface.step;
      mesh.userData.status = frame.status;
    }
    metadata({ surface: props.surface, status: props.status });
    const upload: IAutoMovieRenderSoftBodyObject["update"] = (
      frame: Parameters<IAutoMovieRenderSoftBodyObject["update"]>[0],
    ): void => {
      if (closed) throw new Error("The cloth projection is closed.");
      if (failure !== undefined) throw failure.error;
      const surface: IAutoMovieSoftBodySurface = frame.surface;
      const rawPositions: ArrayLike<number> = surface.mesh.positions;
      const rawNormals: ArrayLike<number> = surface.mesh.normals ?? [];
      const rawUvs: ArrayLike<number> = surface.mesh.uvs ?? [];
      const rawIndices: ArrayLike<number> | null = surface.mesh.indices ?? null;
      const indexLength: number = rawIndices?.length ?? 0;
      const previousIndex: THREE.BufferAttribute | null = geometry.getIndex();
      const position:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute
        | undefined = geometry.getAttribute("position");
      const normal:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute
        | undefined = geometry.getAttribute("normal");
      const uv:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute
        | undefined = geometry.getAttribute("uv");
      // Match three.js r187 index-width selection (`src/utils.js#L61`, MIT)
      // in place so compatible frames update without allocating and retiring a
      // throwaway BufferGeometry and index TypedArray on every step.
      const indexCtor: Uint32ArrayConstructor | Uint16ArrayConstructor =
        needsUint32Index(rawIndices) ? Uint32Array : Uint16Array;
      if (
        isBufferAttribute(position) &&
        isFloat32Array(position.array) &&
        position.array.length === rawPositions.length &&
        isBufferAttribute(normal) &&
        isFloat32Array(normal.array) &&
        normal.array.length === rawNormals.length &&
        isBufferAttribute(uv) &&
        isFloat32Array(uv.array) &&
        uv.array.length === rawUvs.length &&
        previousIndex !== null &&
        previousIndex.array.length === indexLength &&
        previousIndex.array.constructor === indexCtor
      ) {
        try {
          position.array.set(rawPositions);
          position.needsUpdate = true;
          normal.array.set(rawNormals);
          normal.needsUpdate = true;
          // A cloth keeps its triangles and chart, so readers of their versions reuse what they derived.
          if (!holds(uv.array, rawUvs)) {
            uv.array.set(rawUvs);
            uv.needsUpdate = true;
          }
          if (rawIndices !== null && !holds(previousIndex.array, rawIndices)) {
            previousIndex.array.set(rawIndices);
            previousIndex.needsUpdate = true;
          }
          geometry.boundingSphere = softBodyBoundingSphere(surface);
          metadata(frame);
        } catch (error) {
          if (failure === undefined) failure = { error };
          throw error;
        }
        return;
      }

      const candidate: THREE.BufferGeometry = new THREE.BufferGeometry();
      const candidateRetire: () => void =
        softBodyGeometryRetirement(candidate);
      let transferred: boolean = false;
      try {
        fillSoftBodyGeometry(candidate, surface);
        const previousRetire: () => void = retire;
        geometry = candidate;
        mesh.geometry = candidate;
        retire = candidateRetire;
        transferred = true;
        try {
          previousRetire();
        } catch (error) {
          failedRetirement = previousRetire;
          failure = { error };
          throw error;
        }
        metadata(frame);
      } catch (error) {
        if (failure === undefined) failure = { error };
        if (!transferred) restoreRenderModeState([candidateRetire], { error });
        throw error;
      }
    };
    return { object: mesh, update: upload, dispose };
  } catch (error) {
    restoreRenderModeState([dispose], { error });
  }
}

/** Whether a buffer already has these values, as it stores them. */
function holds(buffer: THREE.TypedArray, values: ArrayLike<number>): boolean {
  const single: boolean = isFloat32Array(buffer);
  for (let i: number = 0; i < values.length; ++i)
    if (buffer[i] !== (single ? Math.fround(values[i]!) : values[i]))
      return false;
  return true;
}
