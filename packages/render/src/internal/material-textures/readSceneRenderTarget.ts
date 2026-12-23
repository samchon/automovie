import type { IAutoMovieRenderTextureTarget } from "@automovie/interface";
import * as THREE from "three";

import { isWebGLCubeRenderTarget } from "../three-kinds/isWebGLCubeRenderTarget";
import { measureTextureLevel } from "./measureTextureLevel";
import { measureTextureStorage } from "./measureTextureStorage";
import { readDepthTexelBytes } from "./readDepthTexelBytes";
import { readTextureUploadFormat } from "./readTextureUploadFormat";

/**
 * Read a host-owned target's complete attachment profile before drawing.
 *
 * The bytes cover every colour attachment with its levels, its samples and its
 * depth, times the faces of a cube or the layers of an array or a volume. Depth
 * without a texture of its own is three.js's 24-bit renderbuffer in a 32-bit
 * word. WebGL truncates a fractional target size, so the reported extents are
 * the truncated pixel counts. The target owns its allocation identity apart
 * from its texture's Source. No target state, pixel or caller lifetime changes.
 *
 * @param owner The owner the record names.
 * @param target The host's target.
 * @param transmissionScope The transmission scope the target serves, if any.
 * @returns The target's extents, formats, bytes, mipmapping, samples, depth
 *   bytes and faces.
 */
export function readSceneRenderTarget(
  owner: string,
  target: THREE.RenderTarget,
  transmissionScope?: string,
): IAutoMovieRenderTextureTarget {
  const cube: boolean = isWebGLCubeRenderTarget(target);
  const width: number = Math.floor(target.width);
  const height: number = Math.floor(target.height);
  const depth: THREE.DepthTexture | null = target.depthTexture;
  const depthBytesPerTexel: number | null = !target.depthBuffer
    ? 0
    : readDepthTexelBytes(
        depth === null ? null : depth.type,
        target.stencilBuffer || depth?.format === THREE.DepthStencilFormat,
      );
  // A resolved attachment stands beside its samples, for colour and for depth.
  const layers: number = cube ? 6 : target.depth;
  let storageBytes: number | null =
    depthBytesPerTexel === null
      ? null
      : width * height * depthBytesPerTexel * (1 + target.samples) * layers;
  for (const texture of target.textures) {
    const resolved: number | null = measureTextureStorage(
      texture,
      { width, height },
      cube ? 1 : target.depth,
      texture.mipmaps,
    );
    const base: number | null = measureTextureLevel(texture, { width, height });
    storageBytes =
      storageBytes === null || resolved === null || base === null
        ? null
        : storageBytes +
          resolved * (cube ? 6 : 1) +
          base * target.samples * layers;
  }
  return {
    owner,
    transmissionScope,
    width,
    height,
    formats: target.textures.map(
      (texture: THREE.Texture): ReturnType<typeof readTextureUploadFormat> =>
        readTextureUploadFormat(texture),
    ),
    storageBytes,
    mipmapped: target.textures.some(
      (texture: THREE.Texture): boolean =>
        texture.generateMipmaps || texture.mipmaps.length > 1,
    ),
    samples: target.samples,
    depthBytesPerTexel,
    depthTexture: target.depthBuffer && depth !== null,
    faces: cube ? 6 : 1,
  };
}
