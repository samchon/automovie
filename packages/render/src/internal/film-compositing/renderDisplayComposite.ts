import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmStack,
} from "@automovie/interface";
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
import { createWindowOutline } from "./createWindowOutline";
import { mixShares } from "./mixShares";

/**
 * Mix a picture and any further pictures and plain colours, from the bottom to
 * the top, into the renderer's target, independently attempting host-state
 * restoration after a source, copy or composite failure. The weights of the
 * sources without a window sum to one, and the first source has none. Each
 * source joins the mean of those before it, so two display copies serve any
 * number; every mix before the last rounds to display bytes once more. What a
 * window hides and does not fill is black, or with `transparent` nothing. An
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
  layers: readonly [IDisplayFrame, ...(IDisplayFrame | IDisplayFlat)[]],
  transparent: boolean,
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
  const clearColor: THREE.Color = renderer.getClearColor(compositor.clearColor);
  const clearAlpha: number = renderer.getClearAlpha();
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  const exposure: number = renderer.toneMappingExposure;
  const premultiplied: boolean =
    renderer.getContextAttributes()?.premultipliedAlpha === true;
  const { sources, backing, material, scene, camera, viewport, weights } = compositor;
  let primary: { error: unknown } | undefined;
  let backingSaved: boolean = false;
  try {
    renderer.setRenderTarget(null);
    copyDisplayToTexture(renderer, backing);
    backingSaved = true;
    weights.length = layers.length;
    for (let i: number = 0; i < layers.length; ++i)
      weights[i] = layers[i]!.weight;
    const shares: number[] = mixShares(
      weights,
      (index: number): boolean => windowOf(layers[index]!) !== undefined,
    );
    const last: number = shares.length - 1;
    capture(layers[0], sources[0]);
    for (let index: number = 1; index <= last; ++index) {
      const layer: IDisplayFrame | IDisplayFlat = layers[index]!;
      const window: IAutoMovieFilmStack.IWindow | undefined = windowOf(layer);
      if ("draw" in layer) {
        restoreFramebuffer();
        renderer.setRenderTarget(null);
        capture(layer, sources[1]);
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
      uniforms.share!.value = shares[index]!;
      uniforms.cover!.value = window?.cover ?? shares[index];
      uniforms.opaque!.value = !transparent;
      if (window === undefined) {
        uniforms.outline!.value = null;
        uniforms.corners!.value = 0;
      } else {
        compositor.outline = createWindowOutline(window, compositor.outline);
        uniforms.outline!.value = compositor.outline;
        uniforms.corners!.value = Math.max(window.matte?.length ?? 4, 1);
        frame(uniforms.crop!.value as THREE.Vector4, window.crop);
        frame(uniforms.place!.value as THREE.Vector4, window.place);
      }
      uniforms.plain!.value = !("draw" in layer);
      if (!("draw" in layer))
        (uniforms.plainBytes!.value as THREE.Vector4).set(...layer.bytes);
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
      material.uniforms.outline!.value = null;
    },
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
  function windowOf(
    layer: IDisplayFrame | IDisplayFlat,
  ): IAutoMovieFilmStack.IWindow | undefined {
    return "draw" in layer ? layer.window : undefined;
  }
  function frame(
    into: THREE.Vector4,
    { left, top, right, bottom }: IAutoMovieDeliveryCrop,
  ): void {
    into.set(left, top, right, bottom);
  }
  /** Select the whole canvas; the public setters use logical pixel units. */
  function fillCanvas(): void {
    renderer.setRenderTarget(null);
    renderer.setViewport(
      viewport
        .set(0, 0, compositor.width, compositor.height)
        .divideScalar(renderer.getPixelRatio()),
    );
    renderer.setScissorTest(false);
  }
}
