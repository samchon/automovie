import * as THREE from "three";

import { copyDisplayToTexture } from "../film-compositing/copyDisplayToTexture";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDrawDownsampler } from "./IDrawDownsampler";

const VERTEX_SHADER: string = `precision highp float;
in vec3 position;
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// Bit-exact GLSL3 equivalent of `packDrawPixels` for `factor === 2`:
// sums the four premultiplied RGBA8 texels in integer domain [0, 1020],
// unpremultiplies via exact round-half-up integer division
// `min(255, (sum.rgb * 510 + alpha) / (alpha * 2))`, and flips Y so
// `readRenderTargetPixels` reads rows directly in top-down order.
const FRAGMENT_SHADER: string = `precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform int sourceHeight;
out vec4 fragColor;
void main() {
  int dstX = int(gl_FragCoord.x);
  int dstY = int(gl_FragCoord.y);
  int srcX = dstX * 2;
  int srcYTop = sourceHeight - 1 - dstY * 2;
  int srcYBottom = srcYTop - 1;
  ivec4 p00 = ivec4(floor(texelFetch(source, ivec2(srcX, srcYTop), 0) * 255.0 + 0.5));
  ivec4 p10 = ivec4(floor(texelFetch(source, ivec2(srcX + 1, srcYTop), 0) * 255.0 + 0.5));
  ivec4 p01 = ivec4(floor(texelFetch(source, ivec2(srcX, srcYBottom), 0) * 255.0 + 0.5));
  ivec4 p11 = ivec4(floor(texelFetch(source, ivec2(srcX + 1, srcYBottom), 0) * 255.0 + 0.5));
  ivec4 sum = p00 + p10 + p01 + p11;
  int alpha = sum.a;
  ivec4 result;
  if (alpha == 1020) {
    result = ivec4((sum.rgb + 2) >> 2, 255);
  } else if (alpha > 0) {
    ivec3 rgb = min(ivec3(255), (sum.rgb * 510 + alpha) / (alpha * 2));
    result = ivec4(rgb, (alpha + 2) >> 2);
  } else {
    result = ivec4(0);
  }
  fragColor = vec4(result) / 255.0;
}`;

/**
 * Downsample a 2x-supersampled default framebuffer on the GPU with exact
 * integer 2x2 area filtering, straight-alpha conversion and Y-flip, reading
 * back 4x fewer bytes directly into top-down output RGBA order.
 *
 * Returns `undefined` when GPU downsampling is disabled or unavailable so the
 * caller falls back to CPU `packDrawPixels`.
 */
export function downsampleDrawCanvas(
  downsampler: IDrawDownsampler,
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
  packedBuffer?: Uint8Array,
): Uint8Array | undefined {
  if (
    !downsampler.enabled ||
    downsampler.disposed ||
    width <= 0 ||
    height <= 0 ||
    width % 2 !== 0 ||
    height % 2 !== 0
  )
    return undefined;

  const outWidth: number = width / 2;
  const outHeight: number = height / 2;
  const outLength: number = outWidth * outHeight * 4;
  const out: Uint8Array =
    packedBuffer !== undefined && packedBuffer.length === outLength
      ? packedBuffer
      : new Uint8Array(outLength);

  if (
    downsampler.source === undefined ||
    downsampler.target === undefined ||
    downsampler.sourceWidth !== width ||
    downsampler.sourceHeight !== height
  ) {
    downsampler.source?.dispose();
    downsampler.target?.dispose();
    downsampler.source = new THREE.FramebufferTexture(width, height);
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
    downsampler.sourceWidth = width;
    downsampler.sourceHeight = height;
  }

  if (
    downsampler.geometry === undefined ||
    downsampler.material === undefined ||
    downsampler.scene === undefined ||
    downsampler.camera === undefined
  ) {
    downsampler.geometry = new THREE.PlaneGeometry(2, 2);
    downsampler.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        source: { value: downsampler.source },
        sourceHeight: { value: height },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NoBlending,
    });
    downsampler.scene = new THREE.Scene();
    downsampler.scene.add(
      new THREE.Mesh(downsampler.geometry, downsampler.material),
    );
    downsampler.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  const exposure: number = renderer.toneMappingExposure;
  let primary: { error: unknown } | undefined;
  try {
    copyDisplayToTexture(renderer, downsampler.source);
    const uniforms: THREE.RawShaderMaterial["uniforms"] =
      downsampler.material.uniforms;
    uniforms.source!.value = downsampler.source;
    uniforms.sourceHeight!.value = height;
    renderer.setRenderTarget(downsampler.target);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, outWidth, outHeight);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.render(downsampler.scene, downsampler.camera);
    renderer.readRenderTargetPixels(
      downsampler.target,
      0,
      0,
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
  if (primary === undefined) restoreRenderModeState(operations);
  else restoreRenderModeState(operations, primary);
  return out;
}
