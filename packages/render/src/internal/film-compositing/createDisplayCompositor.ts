import * as THREE from "three";

import { createScreenPlane } from "../raster-processing/createScreenPlane";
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
 * The two sources mix as associated colour, colour times alpha, with alpha at
 * the same weight, and return to straight colour, as `mixStraightAlpha` does
 * on bytes: a transparent source's black then darkens no half-covered edge,
 * and two opaque sources mix exactly as straight colour. A fade mixes toward
 * opaque black, or with `transparent` toward a fully transparent pixel, so
 * only alpha falls.
 */
export function createDisplayCompositor(
  width: number,
  height: number,
): IDisplayCompositor {
  admitDisplayCompositorSize(width, height);
  const geometry: THREE.PlaneGeometry = createScreenPlane("uv");
  const sources: [THREE.FramebufferTexture, THREE.FramebufferTexture] = [
    new THREE.FramebufferTexture(width, height),
    new THREE.FramebufferTexture(width, height),
  ];
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    uniforms: {
      outgoing: { value: sources[0] },
      incoming: { value: sources[1] },
      alpha: { value: 0 },
      fade: { value: false },
      fadeTransparent: { value: false },
      copyBacking: { value: false },
      sourcePremultiplied: { value: false },
      outputPremultiplied: { value: false },
      outputSRGB: { value: false },
    },
    vertexShader: `precision highp float;
        uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
        attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float;
        uniform highp sampler2D outgoing; uniform highp sampler2D incoming;
        uniform float alpha; uniform bool fade; uniform bool fadeTransparent;
        uniform bool copyBacking;
        uniform bool sourcePremultiplied; uniform bool outputPremultiplied;
        uniform bool outputSRGB;
        varying vec2 vUv;
        #include <colorspace_pars_fragment>
        vec4 straight(vec4 value) {
          if (sourcePremultiplied) value.rgb = value.a > 0.0 ? value.rgb / value.a : vec3(0.0);
          return floor(clamp(value, 0.0, 1.0) * 255.0 + 0.5);
        }
        void main() {
          vec4 first = texture2D(outgoing, vUv);
          if (copyBacking) { gl_FragColor = first; return; }
          first = straight(first);
          vec4 second = fade ? vec4(0.0, 0.0, 0.0, fadeTransparent ? 0.0 : 255.0) : straight(texture2D(incoming, vUv));
          // Mix associated colour and alpha at one weight, then return to
          // straight colour; for two opaque bytes this is the straight mix.
          vec4 mixed = mix(vec4(first.rgb * first.a / 255.0, first.a), vec4(second.rgb * second.a / 255.0, second.a), alpha);
          vec4 unassociated = mixed.a > 0.0 ? vec4(mixed.rgb * 255.0 / mixed.a, mixed.a) : vec4(0.0);
          vec4 result = floor(clamp(unassociated, 0.0, 255.0) + 0.5) / 255.0;
          if (outputPremultiplied) result.rgb *= result.a;
          if (outputSRGB) result = sRGBTransferEOTF(result);
          gl_FragColor = result;
        }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
  });
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, material));
  return {
    width,
    height,
    sources,
    backing: new THREE.FramebufferTexture(width, height),
    material,
    geometry,
    scene,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    disposed: false,
    disposalFailure: undefined,
    resizing: undefined,
  };
}
