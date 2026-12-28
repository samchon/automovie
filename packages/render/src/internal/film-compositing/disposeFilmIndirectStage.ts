import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import { releaseFilmIndirectTargets } from "./releaseFilmIndirectTargets";

/** Release the targets, the probe bake, the programs and the quad. */
export function disposeFilmIndirectStage(stage: IFilmIndirectStage): void {
  releaseFilmIndirectTargets(stage);
  stage.probes?.texture.dispose();
  stage.probes = null;
  stage.normal.dispose();
  if (stage.omitted !== null) {
    stage.omitted.dispose();
    stage.omitted = null;
  }
  for (const variant of stage.normalVariants.values()) variant.dispose();
  stage.normalVariants.clear();
  stage.lastNormalVariants.clear();
  stage.occlusion.dispose();
  stage.blur.dispose();
  stage.quad.geometry.dispose();
}
