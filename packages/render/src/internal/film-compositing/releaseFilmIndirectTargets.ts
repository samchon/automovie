import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/** Release the indirect stage's occlusion targets, keeping its programs. */
export function releaseFilmIndirectTargets(
  stage: Pick<IFilmIndirectStage, "targets">,
): void {
  if (stage.targets === null) return;
  stage.targets.normal.depthTexture?.dispose();
  stage.targets.normal.dispose();
  stage.targets.raw.dispose();
  stage.targets.visibility.dispose();
  stage.targets = null;
}
