import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/** Draw one full-frame pass of the indirect stage into a target. */
export function drawFilmIndirectPass(
  stage: Pick<IFilmIndirectStage, "quad" | "frame" | "camera">,
  renderer: IAutoMovieRenderFilmIndirectRenderer,
  material: THREE.RawShaderMaterial,
  target: THREE.WebGLRenderTarget,
): void {
  stage.quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(stage.frame, stage.camera);
}
