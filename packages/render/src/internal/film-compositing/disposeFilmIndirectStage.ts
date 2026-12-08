import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import { releaseFilmIndirectTargets } from "./releaseFilmIndirectTargets";

/** Release the targets, the probe bake, the programs and the quad. */
export function disposeFilmIndirectStage(stage: IFilmIndirectStage): void {
  releaseFilmIndirectTargets(stage);
  stage.probes?.texture.dispose();
  stage.probes = null;
  stage.normal.dispose();
  stage.occlusion.dispose();
  stage.blur.dispose();
  stage.quad.geometry.dispose();
}
