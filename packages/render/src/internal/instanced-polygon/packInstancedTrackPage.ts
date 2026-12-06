import * as THREE from "three";

import { INSTANCED_TRACK_ROW_STRIDE } from "./INSTANCED_TRACK_ROW_STRIDE";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import type { IInstancedTrackPagePlan } from "./IInstancedTrackPagePlan";

/**
 * Pack one time-window page of prepared actor tracks into an RGBA32F
 * `THREE.DataTexture`.
 *
 * Follows `three.js/src/objects/Skeleton.js:computeBoneTexture` and
 * `three.js/src/objects/BatchedMesh.js:_initMatricesTexture`: nearest
 * filtering, clamp-to-edge wrapping, no mipmaps, `NoColorSpace`, read via
 * `texelFetch` in the vertex shader.
 */
export function packInstancedTrackPage(
  tracks: readonly IInstancedPolygonTrack[],
  page: IInstancedTrackPagePlan,
): THREE.DataTexture {
  const data: Float32Array<ArrayBuffer> = new Float32Array(
    page.width * page.height * 4,
  );
  for (let actor: number = 0; actor < tracks.length; ++actor) {
    const track: IInstancedPolygonTrack = tracks[actor]!;
    const rowsPerSample: number = track.order.length + 1;
    const sampleCount: number = track.offsets.length;
    const floatsPerFrame: number =
      sampleCount * rowsPerSample * INSTANCED_TRACK_ROW_STRIDE;
    const actorEnd: number = Math.min(track.frames - 1, page.endFrame);
    const actorStart: number = Math.min(actorEnd, page.startFrame);
    let dst: number = page.actorBaseTexels[actor]! * 4;
    for (let f: number = actorStart; f <= actorEnd; ++f) {
      const srcBase: number = f * floatsPerFrame;
      for (let i: number = 0; i < floatsPerFrame; ++i)
        data[dst++] = track.values[srcBase + i]!;
    }
  }
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data,
    page.width,
    page.height,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}
