import type { IAutoMovieMedium } from "@automovie/interface";
import type * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import type { IFilmMediumPassProps } from "./IFilmMediumPassProps";
import type { IMediumLight } from "./IMediumLight";
import { buildFilmMediumUniforms } from "./buildFilmMediumUniforms";
import { collectMediumLights } from "./collectMediumLights";
import { prepareFilmMediumProgram } from "./prepareFilmMediumProgram";
import { prepareFilmMediumTarget } from "./prepareFilmMediumTarget";
import { readSceneMedia } from "./readSceneMedia";

/**
 * March the media in the scene's air over the linear beauty target, in place,
 * right after the scene's linear light is drawn.
 *
 * It does nothing in clear air. Otherwise it collects the
 * scene's lights and their drawn shadow maps, compiles or reuses the march
 * program for that light signature and count of media, marches into the pass's half-float target
 * reading the linear colour and depth, and copies the result back over the
 * linear colour and alpha, leaving the depth. A single draw uses sample index
 * 0. Nothing is reused from an earlier frame but compiled programs and the
 * target.
 *
 * The renderer's shadow maps are read only when its `shadowMap.enabled` is
 * true, because a disabled renderer leaves stale maps behind. The renderer's
 * target and `autoClear` are restored before returning or throwing.
 */
export function applyFilmMediumPass(
  pass: IFilmMediumPass,
  props: IFilmMediumPassProps,
): void {
  const media: readonly IAutoMovieMedium[] = readSceneMedia(props.scene);
  if (media.length === 0) return;
  const { renderer, linear } = props;
  const lights: IMediumLight[] = collectMediumLights(
    props.scene,
    renderer.shadowMap.enabled === true,
  );
  updateWorldPlacement(props.camera);
  const program: THREE.RawShaderMaterial = prepareFilmMediumProgram(
    pass,
    lights,
    media.length,
    buildFilmMediumUniforms(props, media, lights),
  );
  const target: THREE.WebGLRenderTarget = prepareFilmMediumTarget(
    pass,
    linear.width,
    linear.height,
  );
  const prior: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const autoClear: boolean = renderer.autoClear;
  try {
    pass.quad.material = program;
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.render(pass.frame, pass.camera);
    pass.copy.uniforms.tSource!.value = target.texture;
    pass.quad.material = pass.copy;
    renderer.autoClear = false;
    renderer.setRenderTarget(linear);
    renderer.render(pass.frame, pass.camera);
  } finally {
    renderer.setRenderTarget(prior);
    renderer.autoClear = autoClear;
  }
}
