import * as THREE from "three";

import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import type { IFullFrame } from "../raster-processing/IFullFrame";
import { createFullFrame } from "../raster-processing/createFullFrame";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";
import { readDrawTargetPixels } from "./readDrawTargetPixels";

/**
 * Average each `factor`-by-`factor` block of an `RGBA16F` half-float render
 * target on the GPU, flip it vertically into top-down order (and optionally
 * unpremultiply colour by alpha for transparent display-encoded sRGB), and
 * start reading back `outWidth` x `outHeight` `HALF_FLOAT` samples through a
 * pooled `PIXEL_PACK_BUFFER` and a fence.
 *
 * Preserves unclamped linear HDR values above 1.0 in `RGBA16F` (up to 65,504),
 * shrinking PCIe readback and CPU transfer-encoding work by `factor^2`.
 *
 * Returns `undefined` when GPU readback is disabled or unavailable so the
 * caller can fall back to full-resolution readback.
 */
export function downsampleDeepTarget(
  downsampler: IDrawDownsampler,
  renderer: IDownsampleDeepRenderer,
  source: THREE.WebGLRenderTarget,
  width: number,
  height: number,
  factor: number,
  premultiplied: boolean,
  readBuffer?: Uint16Array,
): Promise<Uint16Array> | undefined {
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
  const out: Uint16Array =
    readBuffer !== undefined && readBuffer.length === outLength
      ? readBuffer
      : new Uint16Array(outLength);

  if (
    downsampler.deepOutTarget === undefined ||
    downsampler.deepOutWidth !== outWidth ||
    downsampler.deepOutHeight !== outHeight
  ) {
    downsampler.deepOutTarget?.dispose();
    downsampler.deepOutTarget = new THREE.WebGLRenderTarget(
      outWidth,
      outHeight,
      {
        format: THREE.RGBAFormat,
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
        colorSpace: THREE.NoColorSpace,
      },
    );
    downsampler.deepOutWidth = outWidth;
    downsampler.deepOutHeight = outHeight;
  }

  if (
    downsampler.deepGeometry === undefined ||
    downsampler.deepMaterial === undefined ||
    downsampler.deepScene === undefined ||
    downsampler.deepCamera === undefined
  ) {
    downsampler.deepMaterial = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        source: { value: source.texture },
        sourceHeight: { value: height },
        factor: { value: factor },
        premultiplied: { value: premultiplied ? 1 : 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NoBlending,
    });
    const { quad, frame, camera }: IFullFrame<THREE.RawShaderMaterial> =
      createFullFrame("position", downsampler.deepMaterial);
    downsampler.deepGeometry = quad.geometry;
    downsampler.deepScene = frame;
    downsampler.deepCamera = camera;
  }

  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  const exposure: number = renderer.toneMappingExposure;
  let primary: { error: unknown } | undefined;
  let reading: Promise<Uint16Array> | undefined;
  try {
    const uniforms: THREE.RawShaderMaterial["uniforms"] =
      downsampler.deepMaterial.uniforms;
    uniforms.source!.value = source.texture;
    uniforms.sourceHeight!.value = height;
    uniforms.factor!.value = factor;
    uniforms.premultiplied!.value = premultiplied ? 1 : 0;
    renderer.setRenderTarget(downsampler.deepOutTarget);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, outWidth, outHeight);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.render(downsampler.deepScene, downsampler.deepCamera);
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
    // The queued transfer still settles into `out`; callers must not pool `out`
    // after a synchronous throw from here.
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

// The rows go down, because the half-float pixels are read back from the top.
const FRAGMENT_SHADER: string = `precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform int sourceHeight;
uniform int factor;
uniform int premultiplied;
out vec4 fragColor;
void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * factor;
  vec4 sum = vec4(0.0);
  for (int y = 0; y < factor; ++y)
    for (int x = 0; x < factor; ++x)
      sum += texelFetch(source, ivec2(corner.x + x, sourceHeight - 1 - (corner.y + y)), 0);
  vec4 mean = sum / float(factor * factor);
  if (premultiplied != 0)
    mean = mean.a > 0.0 ? vec4(mean.rgb / mean.a, mean.a) : vec4(0.0);
  fragColor = mean;
}`;

type IDownsampleDeepRenderer = IAutoMovieRenderFramebufferRenderer &
  Pick<
    THREE.WebGLRenderer,
    | "autoClear"
    | "toneMapping"
    | "toneMappingExposure"
    | "render"
  >;
