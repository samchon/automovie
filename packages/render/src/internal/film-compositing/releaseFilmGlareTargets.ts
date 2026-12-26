import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmTargets } from "./IFilmTargets";

/** Release the glare's pyramid, blur pairs and sum, keeping the linear frame. */
export function releaseFilmGlareTargets(
  targets: Pick<IFilmTargets, "pyramid" | "kernels" | "spread">,
): void {
  const { pyramid, kernels, spread } = targets;
  // A level change retains the linear frame. Detach the old levels before
  // notifying listeners so even a failed change cannot reuse retired targets.
  targets.pyramid = [];
  targets.kernels = [];
  targets.spread = null;
  const releases: (() => void)[] = [];
  for (const target of pyramid) releases.push(() => target.dispose());
  for (const { across, output } of kernels)
    releases.push(() => across.dispose(), () => output.dispose());
  if (spread !== null) releases.push(() => spread.dispose());
  restoreRenderModeState(releases);
}
