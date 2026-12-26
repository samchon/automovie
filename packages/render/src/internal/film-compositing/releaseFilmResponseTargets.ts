import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { releaseFilmGlareTargets } from "./releaseFilmGlareTargets";

/** Release the response stage's targets, keeping its programs. */
export function releaseFilmResponseTargets(
  stage: Pick<IFilmResponseStage, "targets">,
): void {
  const { targets } = stage;
  if (targets === null) return;
  stage.targets = null;
  restoreRenderModeState([
    () => targets.linear.depthTexture?.dispose(),
    () => targets.linear.dispose(),
    () => releaseFilmGlareTargets(targets),
  ]);
}
