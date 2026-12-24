import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { holdStepRaster } from "./holdStepRaster";
import { readPlacedSteps } from "./readPlacedSteps";

/**
 * Run a subject's `prepare` steps in order on its placed scene, and return the
 * ids of those left out for want of a renderer.
 *
 * After each step the renderer's target, viewport and scissor are what they
 * were before it, whether it returned or threw.
 */
export function preparePlacedScene<
  TRenderer extends IAutoMovieRenderDrawScene.IStepRenderer,
>(
  subject: Pick<
    IAutoMovieRenderDrawScene<TRenderer>,
    "inspectPlaced" | "beforeDraw" | "placedSteps"
  >,
  renderer: TRenderer | null,
  seconds: number,
): readonly string[] {
  const skipped: string[] = [];
  for (const step of readPlacedSteps(subject)) {
    if (step.phase !== "prepare") continue;
    if (renderer === null) {
      skipped.push(step.id);
      continue;
    }
    const restore: () => void = holdStepRaster(renderer);
    try {
      step.run(renderer, seconds);
    } finally {
      restore();
    }
  }
  return skipped;
}
