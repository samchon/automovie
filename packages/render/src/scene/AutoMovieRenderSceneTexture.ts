import type {
  IAutoMovieRenderTextureSource,
  IAutoMovieRenderTextureTarget,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import { readEnvironmentColorSpace } from "../internal/environment-lighting/readEnvironmentColorSpace";
import { readTextureUploadFormat } from "../internal/material-textures/readTextureUploadFormat";
import { readTransmissionTextureTarget } from "../internal/material-textures/readTransmissionTextureTarget";

/** Public operations for Auto Movie Scene Texture. */
export namespace AutoMovieRenderSceneTexture {
  /**
   * Observe positive two-dimensional decoded texture extents and current
   * supported upload declarations without changing image, sampling or GPU
   * state. Compressed, array/volume, depth, framebuffer and render-target
   * products remain unsupported or allocation-uncertain under this ordinary
   * decoded-image path. Manual mip data cannot certify native history.
   *
   * The Source and Texture uuids, which Three assigns once per object, describe
   * their sharing in this host. Engine retains the sharing relation rather than
   * token spelling; current representation and upload-state metadata still
   * determine allocation equivalence.
   *
   * Environment conversion reports configured and factory sampler intent
   * because sharp conversion can temporarily upload with another sampler
   * without a later version change. Current properties do not prove an old
   * native state was retired. Hosts retain previous upload phases until their
   * owning release/transition is observed; this read reports neither GLuint
   * count nor independent kernel storage.
   */
  export function readSource(
    asset: string,
    texture: THREE.Texture,
  ): IAutoMovieRenderTextureSource {
    /*
     * Observe positive two-dimensional decoded texture extents and current
     * supported upload declarations without changing image, sampling or GPU state.
     * Compressed, array/volume, depth, framebuffer and render-target products
     * remain unsupported or allocation-uncertain under this ordinary decoded-image
     * path. Manual mip data cannot certify native history.
     *
     * The Source and Texture uuids, which Three assigns once per object, describe
     * their sharing in this host. Engine retains the sharing relation rather than
     * token spelling; current representation and upload-state metadata still
     * determine allocation equivalence.
     *
     * Environment conversion reports configured and factory sampler intent because
     * sharp conversion can temporarily upload with another sampler without a later
     * version change. Current properties do not prove an old native state was
     * retired. Hosts retain previous upload phases until their owning
     * release/transition is observed; this read reports neither GLuint count nor
     * independent kernel storage.
     */
    // three reads a source's size from its own data: a raw texture's fields, a
    // video's frame size or an image's size, and zero for no image.
    const original: ReturnType<typeof extentOf> = extentOf(texture);
    if (original === undefined)
      throw new Error(
        `Texture asset "${asset}" has no decoded two-dimensional extent.`,
      );
    const mipmaps: THREE.Texture["mipmaps"] = texture.mipmaps;
    const manual: boolean = mipmaps.length !== 0;
    const framebuffer: boolean =
      AutoMovieRenderThreeKind.isFramebufferTexture(texture);
    const usesManualBase: boolean =
      manual &&
      !framebuffer &&
      !AutoMovieRenderThreeKind.isDepthTexture(texture) &&
      !texture.isRenderTargetTexture;
    const extent: IReadTextureSourceExtent = usesManualBase
      ? (extentOf(mipmaps[0]!) ?? original)
      : original;
    const unsupportedExtent: boolean =
      texture.depth > 1 ||
      AutoMovieRenderThreeKind.isDataArrayTexture(texture) ||
      AutoMovieRenderThreeKind.isData3DTexture(texture) ||
      AutoMovieRenderThreeKind.isCompressedArrayTexture(texture) ||
      texture.isRenderTargetTexture;
    const format: ReturnType<typeof readTextureUploadFormat> = unsupportedExtent
      ? undefined
      : readTextureUploadFormat(texture);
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
      format,
      sampler,
      samplerState,
      allocationStateKnown:
        !manual &&
        !framebuffer &&
        !unsupportedExtent &&
        !AutoMovieRenderThreeKind.isCompressedTexture(texture) &&
        !AutoMovieRenderThreeKind.isDepthTexture(texture),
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
          AutoMovieRenderThreeKind.isData3DTexture(texture) ||
          AutoMovieRenderThreeKind.isDataArrayTexture(texture) ||
          AutoMovieRenderThreeKind.isCompressedArrayTexture(texture)
            ? texture.wrapR || 0
            : 0,
        ].map((value: unknown): string => (value === null ? "" : String(value))),
      ),
      generateMipmaps: texture.generateMipmaps,
      explicitMipmaps: mipmaps.length > 1,
      mipmapped:
        mipmaps.length > 1 ||
        texture.generateMipmaps ||
        (framebuffer &&
          texture.minFilter !== THREE.NearestFilter &&
          texture.minFilter !== THREE.LinearFilter),
    };
  }

  /**
   * Read a host-owned 2D target's complete attachment profile before drawing.
   * Cube targets retain six color/depth faces; array and volume targets stay
   * unknown. Depth without a custom texture uses the r186 D24/D24S8 four-byte
   * bound; custom float-depth plus stencil uses the eight-byte D32FS8 profile.
   * Native GL dimensions truncate positive fractional target declarations; the
   * reported extents follow that physical pixel population rather than
   * preserving a fractional JavaScript width as an unmeasurable texture. The
   * target owns allocation identity independently of its texture's Source. No
   * target state, pixels or caller lifetime is changed.
   */
  export function readRenderTarget(
    owner: string,
    target: THREE.RenderTarget,
    transmissionScope?: string,
  ): IAutoMovieRenderTextureTarget {
    /*
     * Read a host-owned 2D target's complete attachment profile before drawing.
     * Cube targets retain six color/depth faces; array and volume targets stay
     * unknown. Depth without a custom texture uses the r186 D24/D24S8 four-byte
     * bound; custom float-depth plus stencil uses the eight-byte D32FS8 profile.
     * Native GL dimensions truncate positive fractional target declarations; the
     * reported extents follow that physical pixel population rather than preserving
     * a fractional JavaScript width as an unmeasurable texture. The target owns
     * allocation identity independently of its texture's Source. No target state,
     * pixels or caller lifetime is changed.
     */
    const cube: boolean = AutoMovieRenderThreeKind.isWebGLCubeRenderTarget(
      target,
    );
    const unsupported: boolean =
      target.depth !== 1 ||
      target.textures.some(
        (texture: THREE.Texture): boolean =>
          AutoMovieRenderThreeKind.isDataArrayTexture(texture) ||
          AutoMovieRenderThreeKind.isData3DTexture(texture),
      );
    const depth: THREE.DepthTexture | null = target.depthTexture;
    const depthBytesPerTexel: number | null = !target.depthBuffer
      ? 0
      : depth === null
        ? 4
        : depth.format !== THREE.DepthFormat &&
            depth.format !== THREE.DepthStencilFormat
          ? null
          : depth.type === THREE.FloatType
            ? target.stencilBuffer || depth.format === THREE.DepthStencilFormat
              ? 8
              : 4
            : depth.type === THREE.UnsignedIntType ||
                depth.type === THREE.UnsignedInt248Type
              ? 4
              : depth.type === THREE.UnsignedShortType
                ? target.stencilBuffer ||
                  depth.format === THREE.DepthStencilFormat
                  ? 4
                  : 2
                : null;
    return {
      owner,
      transmissionScope,
      width: Math.floor(target.width),
      height: Math.floor(target.height),
      formats: target.textures.map(
        (
          texture: THREE.Texture,
        ): ReturnType<typeof readTextureUploadFormat> =>
          unsupported ? undefined : readTextureUploadFormat(texture),
      ),
      mipmapped: target.textures.some(
        (texture: THREE.Texture): boolean =>
          texture.generateMipmaps || texture.mipmaps.length > 1,
      ),
      samples: target.samples,
      depthBytesPerTexel,
      depthTexture: target.depthBuffer && depth !== null,
      ...(cube ? { faces: 6 as const } : {}),
    };
  }

  /**
   * Inputs for estimating the native transmission target created for a scene
   * camera by the current renderer host.
   */
  export interface ITransmissionTargetProps {
    /** Stable identity of the scene or viewer that owns this target. */
    owner: string;
    /** Identity of the render pass within the owner. */
    transmissionScope: string;
    /**
     * Current renderer viewport, transmission scale, sample count and
     * extensions.
     */
    renderer: ITransmissionTargetPropsRenderer;
    /** Camera whose structural viewport takes precedence when present. */
    camera: THREE.Camera;
  }

  /** The renderer object of {@link ITransmissionTargetProps}. */
  export type ITransmissionTargetPropsRenderer = {
    getCurrentViewport: THREE.WebGLRenderer["getCurrentViewport"];
    transmissionResolutionScale: number;
    capabilities: Pick<THREE.WebGLRenderer["capabilities"], "samples">;
    extensions: Pick<THREE.WebGLRenderer["extensions"], "has">;
  };

  /**
   * Bound the r186 scene/camera transmission target from the current host
   * state. The native factory uses the physical viewport times transmission
   * scale, a half-float color attachment when supported, full mips and at least
   * four requested samples. D24/D24S8 depth is bounded by four bytes per
   * sample. This is a conservative factory profile, not a driver allocation
   * measurement. The host retains one record per live native scene/camera
   * target, including earlier cameras whose cache survives material removal,
   * until context release.
   */
  export function readTransmissionTarget(
    props: ITransmissionTargetProps,
  ): IAutoMovieRenderTextureTarget {
    return readTransmissionTextureTarget(
      props.owner,
      props.transmissionScope,
      props.renderer,
      props.camera,
    );
  }
}

/*
 * A source's positive two-dimensional extent, read through the size three
 * declares on it: a texture's or cube level's `width`/`height`, a compressed
 * level's or canvas's own fields. Manual history remains uncertified.
 */
function extentOf(source: IExtentOfSource): IExtentOfResult | undefined {
  return source.width > 0 && source.height > 0
    ? { width: source.width, height: source.height }
    : undefined;
}

interface IReadTextureSourceExtent {
  width: number;
  height: number;
}

interface IExtentOfSource {
  width: number;
  height: number;
}

interface IExtentOfResult {
  width: number;
  height: number;
}
