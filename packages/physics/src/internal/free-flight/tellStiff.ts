import type { IFindingReport } from "../findings/IFindingReport";

/**
 * Tell that a step was taken although a force changes too much along it.
 *
 * Steps are not shortened below a least one. Two walks that both reach it take equal steps, so comparing them shows nothing
 * of this error. Whoever takes such a step tells it, once for each report.
 *
 * @param start Second at which the step begins.
 * @param length Its seconds.
 * @param stiffError What `readPull` gives with it, metres. Nothing is told for 0.
 */
export function tellStiff(
  report: IFindingReport,
  start: number,
  length: number,
  stiffError: number,
): void {
  if (stiffError > 0 && report.once("stiff"))
    report.tell(
      "undecided",
      stiffError,
      "an external force whose spatial stiffness settles within the minimum flight step",
      `At second ${start.toPrecision(4)}, the external force exceeded the stiffness step bound by ${stiffError.toPrecision(4)} m even at the minimum step (${length.toPrecision(4)} s); the step was accepted with that residual.`,
      "Soften the external force gradient or simulate the body with AutoMoviePhysicsLooseSimulation.",
    );
}
