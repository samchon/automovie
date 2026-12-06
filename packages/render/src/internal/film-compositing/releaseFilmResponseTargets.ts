import type { IFilmResponseStage } from "./IFilmResponseStage";

/** Release the response stage's targets, keeping its programs. */
export function releaseFilmResponseTargets(
  stage: Pick<IFilmResponseStage, "targets">,
): void {
  if (stage.targets === null) return;
  stage.targets.linear.depthTexture?.dispose();
  stage.targets.linear.dispose();
  for (const target of stage.targets.pyramid) target.dispose();
  for (const kernel of stage.targets.kernels) {
    kernel.across.dispose();
    kernel.output.dispose();
  }
  stage.targets = null;
}
