import type { IFilmTargets } from "./IFilmTargets";

/** Release the glare's pyramid, blur pairs and sum, keeping the linear frame. */
export function releaseFilmGlareTargets(
  targets: Pick<IFilmTargets, "pyramid" | "kernels" | "spread">,
): void {
  for (const target of targets.pyramid) target.dispose();
  for (const kernel of targets.kernels) {
    kernel.across.dispose();
    kernel.output.dispose();
  }
  targets.spread?.dispose();
}
