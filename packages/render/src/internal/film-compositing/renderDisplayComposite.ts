import * as THREE from "three";

import { AutoMovieRenderSceneFramebuffer } from "../../scene/AutoMovieRenderSceneFramebuffer";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { assertDisplayCompositorOpen } from "./assertDisplayCompositorOpen";
import { captureDisplaySource } from "./captureDisplaySource";
import { copyDisplayToTexture } from "./copyDisplayToTexture";
import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * Draw one fade of `outgoing`, or a dissolve of two complementary sources,
 * mixed at `alpha` into the renderer's target, independently attempting
 * host-state restoration after a source, copy or composite failure. An
 * aggregate keeps the original failure first. The previous canvas picture is
 * saved before the sources draw and its restoration is attempted after a
 * failed composite; a failed restoration cannot guarantee the previous display
 * survives.
 *
 * The callbacks keep the compositor and the borrowed renderer alive through
 * the call; a closed compositor refuses before any native observation.
 */
export function renderDisplayComposite(
  compositor: IDisplayCompositor,
  renderer: THREE.WebGLRenderer,
  outgoing: () => void,
  incoming: (() => void) | null,
  alpha: number,
  transparent: boolean = false,
): void {
  assertDisplayCompositorOpen(compositor);
  const target: ReturnType<THREE.WebGLRenderer["getRenderTarget"]> =
    renderer.getRenderTarget();
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const destinationSRGB: boolean =
    target !== null &&
    AutoMovieRenderSceneFramebuffer.readDestinationEncoding(renderer) ===
      "srgb";
  const autoClear: boolean = renderer.autoClear;
  const clearColor: THREE.Color = renderer
    .getClearColor(new THREE.Color())
    .clone();
  const clearAlpha: number = renderer.getClearAlpha();
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  const exposure: number = renderer.toneMappingExposure;
  const premultiplied: boolean =
    renderer.getContextAttributes()?.premultipliedAlpha === true;
  const { sources, backing, material, scene, camera } = compositor;
  let primary: { error: unknown } | undefined;
  let backingSaved: boolean = false;
  try {
    renderer.setRenderTarget(null);
    copyDisplayToTexture(renderer, backing);
    backingSaved = true;
    renderer.setClearColor(clearColor, clearAlpha);
    renderer.clear(true, true, true);
    outgoing();
    captureDisplaySource(renderer, sources[0]);
    if (incoming !== null) {
      restoreFramebuffer();
      renderer.setRenderTarget(null);
      renderer.setClearColor(clearColor, clearAlpha);
      renderer.clear(true, true, true);
      incoming();
      captureDisplaySource(renderer, sources[1]);
    }
    restoreFramebuffer();
    renderer.autoClear = false;
    // The display source already resolved its view, including float-output hosts.
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    const uniforms: THREE.RawShaderMaterial["uniforms"] = material.uniforms;
    uniforms.outgoing!.value = sources[0];
    uniforms.incoming!.value = sources[1];
    uniforms.alpha!.value = alpha;
    uniforms.fade!.value = incoming === null;
    uniforms.fadeTransparent!.value = transparent;
    uniforms.copyBacking!.value = false;
    uniforms.sourcePremultiplied!.value = premultiplied;
    uniforms.outputPremultiplied!.value = target === null && premultiplied;
    uniforms.outputSRGB!.value = destinationSRGB;
    renderer.render(scene, camera);
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    (): void => {
      if (!backingSaved || (target === null && primary === undefined)) return;
      renderer.setRenderTarget(null);
      // Restore the complete saved canvas, even when the source or destination
      // used only a scissored viewport. Public setters use logical pixel units.
      renderer.setViewport(
        new THREE.Vector4(0, 0, compositor.width, compositor.height).divideScalar(
          renderer.getPixelRatio(),
        ),
      );
      renderer.setScissorTest(false);
      renderer.autoClear = false;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1;
      material.uniforms.outgoing!.value = backing;
      material.uniforms.copyBacking!.value = true;
      renderer.render(scene, camera);
    },
    (): void => {
      renderer.autoClear = autoClear;
    },
    (): void => {
      renderer.setClearColor(clearColor, clearAlpha);
    },
    restoreFramebuffer,
    (): void => {
      renderer.toneMapping = toneMapping;
    },
    (): void => {
      renderer.toneMappingExposure = exposure;
    },
  ];
  if (primary === undefined) restoreRenderModeState(operations);
  else restoreRenderModeState(operations, primary);
}
