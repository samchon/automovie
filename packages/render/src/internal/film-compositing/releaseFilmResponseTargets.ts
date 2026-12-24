import type { IFilmResponseStage } from "./IFilmResponseStage";
import { releaseFilmGlareTargets } from "./releaseFilmGlareTargets";

/** Release the response stage's targets, keeping its programs. */
export function releaseFilmResponseTargets(
  stage: Pick<IFilmResponseStage, "targets">,
): void {
  if (stage.targets === null) return;
  stage.targets.linear.depthTexture?.dispose();
  stage.targets.linear.dispose();
  releaseFilmGlareTargets(stage.targets);
  stage.targets = null;
}
