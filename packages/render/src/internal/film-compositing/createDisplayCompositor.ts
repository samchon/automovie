import * as THREE from "three";

import type { IFullFrame } from "../raster-processing/IFullFrame";
import { createFullFrame } from "../raster-processing/createFullFrame";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import { admitDisplayCompositorSize } from "./admitDisplayCompositorSize";

/**
 * Open a display compositor whose copies have a drawing-buffer extent.
 *
 * Each source callback draws to the default framebuffer, where Three applies
 * its scene-owned display transform and each material's toneMapped policy.
 * FramebufferTexture copies those resolved bytes without a CPU readback. The
 * raw quad then applies the delivered byte operator without another tone or
 * encoding transform. Source renders retain the renderer's own antialiasing. A
 * caller-owned destination receives this display product, not scene radiance;
 * its canvas backing is saved and restored while that destination is active.
 * Scalar interpolation uses highp Float32: opaque rounding thresholds can
 * differ by one byte from Float64 delivery. Endpoints and identical sources
 * retain identity. A premultiplied canvas is an associated display product,
 * whose low-alpha straight RGB extraction is not arbitrary straight delivery;
 * use a straight target for that product. Native sRGB destinations receive the
 * canonical inverse transfer before their automatic encoding, preserving the
 * display-byte domain rather than applying another view transform.
 *
 * The sources mix in linear light as associated colour, colour times alpha,
 * with alpha at the same weight, and return to straight display bytes, as
 * `mixStraightAlpha` does: half of white over black gives half the light, and a
 * transparent source's black darkens no half-covered edge. The second source
 * may be a plain colour in display bytes; toward a fully transparent one only
 * alpha falls.
 *
 * A second source with a window shows its `crop` inside the `outline` alone,
 * where it hides `cover` of what lies under it. The outline is sampled on a grid
 * of four by four in each pixel by the even-odd rule, and a picture that is
 * made smaller is averaged over the pixels that fall into one.
 */
export function createDisplayCompositor(
  width: number,
  height: number,
): IDisplayCompositor {
  admitDisplayCompositorSize(width, height);
  const sources: [THREE.FramebufferTexture, THREE.FramebufferTexture] = [
    new THREE.FramebufferTexture(width, height),
    new THREE.FramebufferTexture(width, height),
  ];
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    uniforms: {
      outgoing: { value: sources[0] },
      incoming: { value: sources[1] },
      share: { value: 0 },
      cover: { value: 0 },
      outline: { value: null },
      corners: { value: 0 },
      crop: { value: new THREE.Vector4(0, 0, 1, 1) },
      place: { value: new THREE.Vector4(0, 0, 1, 1) },
      opaque: { value: false },
      plain: { value: false },
      plainBytes: { value: new THREE.Vector4() },
      copyBacking: { value: false },
      sourcePremultiplied: { value: false },
      outputPremultiplied: { value: false },
      outputSRGB: { value: false },
    },
    glslVersion: THREE.GLSL3,
    vertexShader: `precision highp float;
        uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
        in vec3 position; in vec2 uv; out vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float;
        uniform highp sampler2D outgoing; uniform highp sampler2D incoming;
        // Left, top, right and bottom from the top left, as the outline is.
        uniform vec4 crop; uniform vec4 place;
        uniform highp sampler2D outline; uniform int corners;
        uniform float share; uniform float cover; uniform bool opaque;
        uniform bool plain; uniform vec4 plainBytes;
        uniform bool copyBacking;
        uniform bool sourcePremultiplied; uniform bool outputPremultiplied;
        uniform bool outputSRGB;
        in vec2 vUv; out vec4 pixel;
        #include <colorspace_pars_fragment>
        vec4 straight(vec4 value) {
          if (sourcePremultiplied) value.rgb = value.a > 0.0 ? value.rgb / value.a : vec3(0.0);
          return floor(clamp(value, 0.0, 1.0) * 255.0 + 0.5) / 255.0;
        }
        // Associated linear light of a straight display colour.
        vec4 light(vec4 display) {
          vec4 value = sRGBTransferEOTF(display);
          return vec4(value.rgb * value.a, value.a);
        }
        vec4 texel(ivec2 at) {
          ivec2 size = textureSize(incoming, 0);
          ivec2 first = max(ivec2(floor(crop.xy * vec2(size))), ivec2(0));
          ivec2 last = max(first, min(ivec2(ceil(crop.zw * vec2(size))), size) - 1);
          at = clamp(at, first, last);
          return light(straight(texelFetch(incoming, ivec2(at.x, size.y - 1 - at.y), 0)));
        }
        vec4 between(vec2 at) {
          vec2 base = floor(at - 0.5);
          vec2 part = at - 0.5 - base;
          ivec2 corner = ivec2(base);
          return mix(
            mix(texel(corner), texel(corner + ivec2(1, 0)), part.x),
            mix(texel(corner + ivec2(0, 1)), texel(corner + ivec2(1, 1)), part.x),
            part.y);
        }
        vec4 framed(vec2 at) {
          vec2 scale = (crop.zw - crop.xy) / (place.zw - place.xy);
          vec2 centre = (crop.xy + (at - place.xy) * scale) * vec2(textureSize(incoming, 0));
          ivec2 taps = max(ivec2(floor(scale + 0.5)), ivec2(1));
          vec4 sum = vec4(0.0);
          for (int y = 0; y < taps.y; ++y)
            for (int x = 0; x < taps.x; ++x)
              sum += between(centre + ((vec2(x, y) + 0.5) / vec2(taps) - 0.5) * scale);
          return sum / float(taps.x * taps.y);
        }
        bool holds(vec2 at) {
          bool inside = false;
          for (int index = 0; index < corners; ++index) {
            vec2 a = texelFetch(outline, ivec2(index, 0), 0).xy;
            vec2 b = texelFetch(outline, ivec2((index + 1) % corners, 0), 0).xy;
            if ((a.y > at.y) != (b.y > at.y) &&
              at.x < (b.x - a.x) * (at.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
          }
          return inside;
        }
        float coverage(vec2 at) {
          vec2 size = vec2(textureSize(outgoing, 0));
          int inside = 0;
          for (int y = 0; y < 4; ++y)
            for (int x = 0; x < 4; ++x)
              if (holds(at + ((vec2(x, y) + 0.5) / 4.0 - 0.5) / size)) ++inside;
          return float(inside) / 16.0;
        }
        void main() {
          vec4 first = texture(outgoing, vUv);
          if (copyBacking) { pixel = first; return; }
          vec4 under = light(straight(first));
          vec2 at = vec2(vUv.x, 1.0 - vUv.y);
          float held = corners == 0 ? 1.0 : coverage(at);
          vec4 second = held == 0.0 ? vec4(0.0) : corners > 0 ? framed(at)
            : light(plain ? plainBytes / 255.0 : straight(texture(incoming, vUv)));
          vec4 mixed = under * (1.0 - cover * held) + second * share * held;
          // Black takes what a picture hides and does not fill.
          if (opaque) mixed.a += max(cover - share, 0.0) * held;
          vec4 unassociated = mixed.a > 0.0 ? vec4(mixed.rgb / mixed.a, mixed.a) : vec4(0.0);
          vec4 result = floor(clamp(sRGBTransferOETF(unassociated), 0.0, 1.0) * 255.0 + 0.5) / 255.0;
          if (outputPremultiplied) result.rgb *= result.a;
          if (outputSRGB) result = sRGBTransferEOTF(result);
          pixel = result;
        }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
  });
  const { quad, frame, camera }: IFullFrame<THREE.RawShaderMaterial> =
    createFullFrame("uv", material);
  return {
    width,
    height,
    sources,
    backing: new THREE.FramebufferTexture(width, height),
    material,
    geometry: quad.geometry,
    scene: frame,
    camera,
    outline: null,
    clearColor: new THREE.Color(),
    viewport: new THREE.Vector4(),
    weights: [],
    disposed: false,
    disposalFailure: undefined,
    resizing: undefined,
  };
}
