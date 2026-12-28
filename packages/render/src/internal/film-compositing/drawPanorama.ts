import * as THREE from "three";

import { keepShadows } from "../environment-lighting/keepShadows";
import type { IFullFrame } from "../raster-processing/IFullFrame";
import { createFullFrame } from "../raster-processing/createFullFrame";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { collectPopulationVisibilityOverrides } from "../visibility/collectPopulationVisibilityOverrides";
import { withScopedVisibility } from "../visibility/withScopedVisibility";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IPanoramaFrame } from "./IPanoramaFrame";
import { PANORAMA_FRAMES } from "./PANORAMA_FRAMES";
import { createBeautyDisplayTarget } from "./createBeautyDisplayTarget";
import { disposePanoramaFrame } from "./disposePanoramaFrame";

/**
 * Draw the whole sphere around a camera over the renderer's current viewport.
 *
 * Its width is one turn and its height half a turn. Each of the six views is drawn
 * as a picture of its own, with as many pixels at its middle as the panorama has
 * there, and its part of the sphere is copied. What a pass takes from the whole
 * picture, such as a glare or an exposure, therefore ends at the edge of a view, and a
 * depth or a normal is that of its view. The views show one instant, so the first draws
 * the shadow maps for all. The renderer keeps the view's target and the copying program
 * for its next panorama, until `disposePanoramaFrame`.
 *
 * @param scene What the views show.
 * @param smooth Whether the values of neighbours may be mixed; false for a mask.
 * @param draw Draws one view into the renderer's current target of that size.
 */
export function drawPanorama(
  renderer: Pick<
    THREE.WebGLRenderer,
    "autoClear" | "getCurrentViewport" | "getRenderTarget" | "render" | "setRenderTarget"
  >,
  scene: THREE.Object3D,
  camera: PanoramaCamera,
  smooth: boolean,
  draw: (camera: THREE.Camera, width: number, height: number) => void,
): void {
  const prior: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const { autoClear }: typeof renderer = renderer;
  const viewport: THREE.Vector4 = renderer.getCurrentViewport(
    new THREE.Vector4(),
  );
  // A view has w / 2 pixels to a radian at its middle, the panorama w / 2 pi.
  const width: number = Math.ceil(viewport.z / Math.PI);
  const height: number = Math.ceil((2 * viewport.w) / Math.PI);
  let kept: IPanoramaFrame | undefined = PANORAMA_FRAMES.get(renderer);
  if (kept === undefined) {
    kept = { full: createCopy(), face: null };
    PANORAMA_FRAMES.set(renderer, kept);
  }
  const { full }: IPanoramaFrame = kept;
  if (kept.face?.prior !== prior || kept.face.smooth !== smooth) {
    kept.face?.target.dispose();
    kept.face =
      { target: createTarget(prior, smooth, width, height), prior, smooth };
  }
  const { target }: IPanoramaFrame.IFace = kept.face;
  target.setSize(width, height);
  full.quad.material.uniforms.tView!.value = target.texture;
  const release: (() => void)[] = [
    () => renderer.setRenderTarget(prior),
    () => {
      renderer.autoClear = autoClear;
    },
  ];
  const panoramaOverrides = collectPopulationVisibilityOverrides(
    scene,
    camera,
    "beauty",
  );
  try {
    withScopedVisibility(panoramaOverrides, (): void => {
      for (const [index, { camera: view, turn }] of camera.views().entries()) {
        renderer.autoClear = true;
        renderer.setRenderTarget(target);
        draw(view, width, height);
        if (index === 0) release.push(keepShadows(scene));
        full.quad.material.uniforms.uTurn!.value = turn;
        renderer.setRenderTarget(prior);
        renderer.autoClear = false;
        renderer.render(full.frame, full.camera);
      }
    });
  } catch (error) {
    // A renderer that failed may never draw again, so nothing is kept for it.
    release.push(() => disposePanoramaFrame(renderer));
    restoreRenderModeState(release, { error });
  }
  restoreRenderModeState(release);
}

/** The quad that copies a view onto its part of the sphere. */
function createCopy(): IFullFrame<THREE.RawShaderMaterial> {
  return createFullFrame(
    "uv",
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FILM_RESPONSE_SHADERS.vertex,
      fragmentShader: FRAGMENT,
      uniforms: {
        tView: { value: null },
        uTurn: { value: new THREE.Matrix4() },
      },
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    }),
  );
}

/** A target that takes a picture as the current one does. */
function createTarget(
  prior: THREE.WebGLRenderTarget | null,
  smooth: boolean,
  width: number,
  height: number,
): THREE.WebGLRenderTarget {
  const target: THREE.WebGLRenderTarget =
    prior === null || "isXRRenderTarget" in prior
      ? createBeautyDisplayTarget(width, height)
      : prior.clone();
  target.texture.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  target.texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  if (!smooth) target.samples = 0;
  return target;
}

const FRAGMENT: string = /* glsl */ `
precision highp float;
uniform sampler2D tView;
uniform mat4 uTurn;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 angle = (vUv - 0.5) * vec2(6.283185307179586, 3.141592653589793);
  vec3 away = vec3(cos(angle.y) * sin(angle.x), sin(angle.y), -cos(angle.y) * cos(angle.x));
  // Times the inverse of a turn.
  vec3 d = away * mat3(uTurn);
  // An edge belongs to both of its views, so that rounding leaves no gap.
  if (-d.z < 0.99999 * max(abs(d.x), abs(d.y))) discard;
  outColor = texture(tView, 0.5 - 0.5 * d.xy / d.z);
}
`;
