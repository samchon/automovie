import * as THREE from "three";

import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { copyDisplayToTexture } from "../film-compositing/copyDisplayToTexture";
import { DISPLAY_AVERAGE } from "../raster-processing/DISPLAY_AVERAGE";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import type { IFullFrame } from "../raster-processing/IFullFrame";
import { createFullFrame } from "../raster-processing/createFullFrame";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";
import { readDrawTargetPixels } from "./readDrawTargetPixels";

/**
 * Average each `factor`-by-`factor` block of a default framebuffer on the GPU
 * and flip it, by the rule of `packDrawPixels`, and start reading back top-down
 * straight-alpha RGBA bytes through a pooled `PIXEL_PACK_BUFFER` and a fence.
 *
 * The GPU commands are queued and the renderer's state restored before this
 * returns, so the caller can assemble CPU-side results while the transfer
 * completes and await the promise last.
 *
 * Returns `undefined` when GPU readback is disabled or unavailable so the
 * caller falls back to CPU `packDrawPixels`.
 */
export function downsampleDrawCanvas(
  downsampler: IDrawDownsampler,
  renderer: IDownsampleRenderer,
  width: number,
  height: number,
  factor: number,
  packedBuffer?: Uint8Array,
): Promise<Uint8Array> | undefined {
  const context: IDrawPixelPackContext | undefined = downsampler.context;
  if (
    context === undefined ||
    !downsampler.enabled ||
    downsampler.disposed ||
    factor < 1 ||
    width <= 0 ||
    height <= 0 ||
    width % factor !== 0 ||
    height % factor !== 0
  )
    return undefined;

  const outWidth: number = width / factor;
  const outHeight: number = height / factor;
  const outLength: number = outWidth * outHeight * 4;
  const out: Uint8Array =
    packedBuffer !== undefined && packedBuffer.length === outLength
      ? packedBuffer
      : new Uint8Array(outLength);

  if (
    downsampler.source === undefined ||
    downsampler.sourceWidth !== width ||
    downsampler.sourceHeight !== height
  ) {
    downsampler.source?.dispose();
    downsampler.source = new THREE.FramebufferTexture(width, height);
    downsampler.sourceWidth = width;
    downsampler.sourceHeight = height;
  }

  if (
    downsampler.target === undefined ||
    downsampler.targetWidth !== outWidth ||
    downsampler.targetHeight !== outHeight
  ) {
    downsampler.target?.dispose();
    downsampler.target = new THREE.WebGLRenderTarget(outWidth, outHeight, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
      colorSpace: THREE.NoColorSpace,
    });
    downsampler.targetWidth = outWidth;
    downsampler.targetHeight = outHeight;
  }

  if (
    downsampler.geometry === undefined ||
    downsampler.material === undefined ||
    downsampler.scene === undefined ||
    downsampler.camera === undefined
  ) {
    downsampler.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        source: { value: downsampler.source },
        sourceHeight: { value: height },
        factor: { value: factor },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NoBlending,
    });
    const { quad, frame, camera }: IFullFrame<THREE.RawShaderMaterial> =
      createFullFrame("position", downsampler.material);
    downsampler.geometry = quad.geometry;
    downsampler.scene = frame;
    downsampler.camera = camera;
  }

  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  const exposure: number = renderer.toneMappingExposure;
  let primary: { error: unknown } | undefined;
  let reading: Promise<Uint8Array> | undefined;
  try {
    copyDisplayToTexture(renderer, downsampler.source);
    const uniforms: THREE.RawShaderMaterial["uniforms"] =
      downsampler.material.uniforms;
    uniforms.source!.value = downsampler.source;
    uniforms.sourceHeight!.value = height;
    uniforms.factor!.value = factor;
    renderer.setRenderTarget(downsampler.target);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, outWidth, outHeight);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.render(downsampler.scene, downsampler.camera);
    // Queue the pack copy and its fence while the target is bound, before
    // restoring state, so the WebGL state is clean during the transfer.
    reading = readDrawTargetPixels(
      downsampler,
      context,
      outWidth,
      outHeight,
      out,
    );
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    (): void => {
      renderer.autoClear = autoClear;
    },
    (): void => {
      renderer.toneMapping = toneMapping;
    },
    (): void => {
      renderer.toneMappingExposure = exposure;
    },
    restoreFramebuffer,
  ];
  if (primary !== undefined) restoreRenderModeState(operations, primary);
  try {
    restoreRenderModeState(operations);
  } catch (error) {
    // The queued transfer still settles; nothing awaits it once restoring fails.
    void reading!.catch((): undefined => undefined);
    throw error;
  }
  return reading!;
}

const VERTEX_SHADER: string = `precision highp float;
in vec3 position;
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// The rows go down, because the bytes are read back from the top.
const FRAGMENT_SHADER: string = `precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform int sourceHeight;
uniform int factor;
out vec4 fragColor;
${DISPLAY_AVERAGE}
void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * factor;
  fragColor = averageDisplay(source, ivec2(corner.x, sourceHeight - 1 - corner.y), -1, factor);
}`;

type IDownsampleRenderer = IAutoMovieRenderFramebufferRenderer &
  Pick<
    THREE.WebGLRenderer,
    | "autoClear"
    | "toneMapping"
    | "toneMappingExposure"
    | "resetState"
    | "copyFramebufferToTexture"
    | "render"
  >;
