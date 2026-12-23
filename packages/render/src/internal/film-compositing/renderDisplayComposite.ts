import * as THREE from "three";

import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { readFramebufferDestinationEncoding } from "../raster-processing/readFramebufferDestinationEncoding";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { IDisplayFlat } from "./IDisplayFlat";
import type { IDisplayFrame } from "./IDisplayFrame";
import { assertDisplayCompositorOpen } from "./assertDisplayCompositorOpen";
import { captureDisplaySource } from "./captureDisplaySource";
import { copyDisplayToTexture } from "./copyDisplayToTexture";
import { mixShares } from "./mixShares";

/**
 * Mix one picture or more and any plain colours, whose weights sum to one, into
 * the renderer's target, independently attempting host-state restoration after
 * a source, copy or composite failure. Each source joins the mean of those
 * before it, so two display copies serve any number; every mix before the last
 * rounds to display bytes once more. An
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
  frames: readonly IDisplayFrame[],
  flats: readonly IDisplayFlat[],
): void {
  assertDisplayCompositorOpen(compositor);
  const target: ReturnType<THREE.WebGLRenderer["getRenderTarget"]> =
    renderer.getRenderTarget();
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const destinationSRGB: boolean =
    target !== null &&
    readFramebufferDestinationEncoding(renderer) ===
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
    const shares: number[] = mixShares(
      [...frames, ...flats].map(
        ({ weight }: IDisplayFrame | IDisplayFlat): number => weight,
      ),
    );
    const last: number = shares.length - 1;
    capture(frames[0]!, sources[0]);
    for (let index: number = 1; index <= last; ++index) {
      const flat: IDisplayFlat | undefined = flats[index - frames.length];
      if (flat === undefined) {
        restoreFramebuffer();
        renderer.setRenderTarget(null);
        capture(frames[index]!, sources[1]);
      }
      restoreFramebuffer();
      if (index < last) fillCanvas();
      renderer.autoClear = false;
      // The display source already resolved its view, including float-output hosts.
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1;
      const onCanvas: boolean = target === null || index < last;
      const uniforms: THREE.RawShaderMaterial["uniforms"] = material.uniforms;
      uniforms.outgoing!.value = sources[0];
      uniforms.incoming!.value = sources[1];
      uniforms.alpha!.value = shares[index]!;
      uniforms.plain!.value = flat !== undefined;
      if (flat !== undefined)
        (uniforms.plainBytes!.value as THREE.Vector4).set(...flat.bytes);
      uniforms.copyBacking!.value = false;
      uniforms.sourcePremultiplied!.value = premultiplied;
      uniforms.outputPremultiplied!.value = onCanvas && premultiplied;
      uniforms.outputSRGB!.value = destinationSRGB && !onCanvas;
      renderer.render(scene, camera);
      if (index === last) break;
      copyDisplayToTexture(renderer, sources[0]);
      renderer.autoClear = autoClear;
      renderer.toneMapping = toneMapping;
      renderer.toneMappingExposure = exposure;
    }
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    (): void => {
      if (!backingSaved || (target === null && primary === undefined)) return;
      // Restore the complete saved canvas, even when the source or destination
      // used only a scissored viewport.
      fillCanvas();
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

  function capture(frame: IDisplayFrame, into: THREE.FramebufferTexture): void {
    renderer.setClearColor(clearColor, clearAlpha);
    renderer.clear(true, true, true);
    frame.draw();
    captureDisplaySource(renderer, into);
  }
  /** Select the whole canvas; the public setters use logical pixel units. */
  function fillCanvas(): void {
    renderer.setRenderTarget(null);
    renderer.setViewport(
      new THREE.Vector4(0, 0, compositor.width, compositor.height).divideScalar(
        renderer.getPixelRatio(),
      ),
    );
    renderer.setScissorTest(false);
  }
}
