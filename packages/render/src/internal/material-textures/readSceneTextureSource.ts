import type {
  IAutoMovieRenderTextureSource,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";

import { readEnvironmentColorSpace } from "../environment-lighting/readEnvironmentColorSpace";
import { isCompressedArrayTexture } from "../three-kinds/isCompressedArrayTexture";
import { isCompressedTexture } from "../three-kinds/isCompressedTexture";
import { isCubeTexture } from "../three-kinds/isCubeTexture";
import { isData3DTexture } from "../three-kinds/isData3DTexture";
import { isDataArrayTexture } from "../three-kinds/isDataArrayTexture";
import { isDepthTexture } from "../three-kinds/isDepthTexture";
import { isFramebufferTexture } from "../three-kinds/isFramebufferTexture";
import type { ITextureExtent } from "./ITextureExtent";
import { extentOf } from "./extentOf";
import { measureTextureStorage } from "./measureTextureStorage";
import { readTextureUploadFormat } from "./readTextureUploadFormat";

/**
 * Observe a decoded texture's extent, upload declarations and bytes.
 *
 * The extent is that of one face or layer, and the read changes no image,
 * sampling or GPU state. The bytes cover every face, layer and level of any
 * format three.js has a size for: plain, block-compressed or depth. A
 * framebuffer copy and a render target's texture keep an unknown allocation
 * state, since their owner allocates them, and so do levels set by hand on an
 * uncompressed texture, whose generation flag three.js changes at the upload.
 *
 * The Source and Texture uuids, which Three assigns once per object, describe
 * their sharing in this host. The engine keeps the sharing relation, not the
 * token spelling; representation and upload-state metadata still decide
 * allocation equivalence.
 *
 * Environment conversion reports both the configured and the conversion
 * sampler, because the conversion can upload with another sampler without a
 * later version change. Current properties do not prove an earlier native
 * state was retired, so hosts keep earlier upload phases until their owning
 * release or transition is observed. The read reports neither a GL texture
 * count nor kernel storage.
 *
 * @param asset The asset name the record and refusal carry.
 * @param texture The host's texture.
 * @returns The texture's extent, upload, sampler, colour space, identity and
 *   mipmap facts.
 * @throws When the texture has no decoded two-dimensional extent.
 */
export function readSceneTextureSource(
  asset: string,
  texture: THREE.Texture,
): IAutoMovieRenderTextureSource {
  // three reads a source's size from its own data: a raw texture's fields, a
  // video's frame size or an image's size, and zero for no image.
  // The faces of a cube are a list, so the first one speaks for all.
  const face: (ITextureExtent & { mipmaps?: ITextureExtent[] }) | undefined =
    isCubeTexture(texture)
      ? (
          texture.images as (ITextureExtent & { mipmaps?: ITextureExtent[] })[]
        )[0]
      : texture;
  const original: ITextureExtent | undefined =
    face === undefined ? undefined : extentOf(face);
  if (original === undefined)
    throw new Error(
      `Texture asset "${asset}" has no decoded two-dimensional extent.`,
    );
  const mipmaps: THREE.Texture["mipmaps"] = texture.mipmaps;
  const manual: boolean = mipmaps.length !== 0;
  const framebuffer: boolean =
    isFramebufferTexture(texture);
  const usesManualBase: boolean =
    manual &&
    !framebuffer &&
    !isDepthTexture(texture) &&
    !texture.isRenderTargetTexture;
  const extent: ITextureExtent = usesManualBase
    ? (extentOf(mipmaps[0]!) ?? original)
    : original;
  const levels: readonly ITextureExtent[] =
    face?.mipmaps !== undefined && face.mipmaps.length !== 0
      ? face.mipmaps
      : mipmaps;
  const cube: boolean = isCubeTexture(texture);
  const storage: number | null = measureTextureStorage(
    texture,
    extent,
    cube ? 1 : Math.max(1, texture.depth),
    levels,
  );
  function wrap(
    value: THREE.Wrapping,
  ): "clamp" | "repeat" | "mirror" | undefined {
    return value === THREE.RepeatWrapping
      ? "repeat"
      : value === THREE.MirroredRepeatWrapping
        ? "mirror"
        : value === THREE.ClampToEdgeWrapping
          ? "clamp"
          : undefined;
  }
  const minFilter:
    | NonNullable<IAutoMovieTextureReference["sampler"]>["minFilter"]
    | undefined =
    texture.minFilter === THREE.NearestFilter
      ? "nearest"
      : texture.minFilter === THREE.LinearFilter
        ? "linear"
        : texture.minFilter === THREE.NearestMipmapLinearFilter
          ? "nearestMipmapLinear"
          : texture.minFilter === THREE.LinearMipmapLinearFilter
            ? "linearMipmapLinear"
            : undefined;
  const wrapS: ReturnType<typeof wrap> = wrap(texture.wrapS);
  const wrapT: ReturnType<typeof wrap> = wrap(texture.wrapT);
  const magFilter:
    | NonNullable<IAutoMovieTextureReference["sampler"]>["magFilter"]
    | undefined =
    texture.magFilter === THREE.NearestFilter
      ? "nearest"
      : texture.magFilter === THREE.LinearFilter
        ? "linear"
        : undefined;
  const sampler: IAutoMovieTextureReference["sampler"] =
    minFilter === undefined ||
    wrapS === undefined ||
    wrapT === undefined ||
    magFilter === undefined
      ? undefined
      : {
          wrapS,
          wrapT,
          minFilter,
          magFilter,
        };
  const nativeMinFilter: boolean = [
    THREE.NearestFilter,
    THREE.LinearFilter,
    THREE.NearestMipmapNearestFilter,
    THREE.NearestMipmapLinearFilter,
    THREE.LinearMipmapNearestFilter,
    THREE.LinearMipmapLinearFilter,
  ].includes(texture.minFilter);
  const samplerState: string | null =
    wrapS === undefined ||
    wrapT === undefined ||
    magFilter === undefined ||
    !nativeMinFilter
      ? null
      : JSON.stringify([
          texture.wrapS,
          texture.wrapT,
          texture.minFilter,
          texture.magFilter,
        ]);
  const conversionMinFilter: THREE.MinificationTextureFilter =
    texture.minFilter === THREE.LinearMipmapLinearFilter
      ? THREE.LinearFilter
      : texture.minFilter;
  const environmentSampler: IAutoMovieTextureReference["sampler"] =
    sampler === undefined
      ? undefined
      : {
          ...sampler,
          minFilter:
            texture.minFilter === THREE.LinearMipmapLinearFilter
              ? ("linear" as const)
              : sampler.minFilter,
        };
  return {
    asset,
    width: extent.width,
    height: extent.height,
    format: readTextureUploadFormat(texture),
    storageBytes: storage === null || !cube ? storage : 6 * storage,
    sampler,
    samplerState,
    allocationStateKnown:
      (!manual || isCompressedTexture(texture)) &&
      !framebuffer &&
      !texture.isRenderTargetTexture,
    colorSpace:
      texture.colorSpace === THREE.SRGBColorSpace
        ? "srgb"
        : texture.colorSpace === THREE.NoColorSpace
          ? "linear"
          : texture.colorSpace === THREE.LinearSRGBColorSpace
            ? "linear-environment"
            : undefined,
    environmentColorSpace: readEnvironmentColorSpace(texture),
    environmentSampler,
    environmentSamplerState:
      samplerState === null
        ? null
        : JSON.stringify([
            texture.wrapS,
            texture.wrapT,
            conversionMinFilter,
            texture.magFilter,
          ]),
    environmentBackgroundFormat:
      texture.type === THREE.UnsignedByteType
        ? "rgba8"
        : texture.type === THREE.HalfFloatType
          ? "rgba16f"
          : texture.type === THREE.FloatType
            ? "rgba32f"
            : undefined,
    sourceIdentity: `texture-source:${texture.source.uuid}`,
    textureIdentity: `texture-object:${texture.uuid}`,
    uploadState: JSON.stringify(
      [
        texture.format,
        texture.type,
        texture.internalFormat,
        texture.anisotropy,
        texture.flipY,
        texture.premultiplyAlpha,
        texture.unpackAlignment,
        texture.generateMipmaps,
        isData3DTexture(texture) ||
        isDataArrayTexture(texture) ||
        isCompressedArrayTexture(texture)
          ? texture.wrapR || 0
          : 0,
      ].map((value: unknown): string => (value === null ? "" : String(value))),
    ),
    generateMipmaps: texture.generateMipmaps,
    explicitMipmaps: levels.length > 1,
    mipmapped:
      levels.length > 1 ||
      texture.generateMipmaps ||
      (framebuffer &&
        texture.minFilter !== THREE.NearestFilter &&
        texture.minFilter !== THREE.LinearFilter),
  };
}
