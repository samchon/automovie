import type { IAutoMovieMotionHumanStrikingAim } from "@automovie/interface";

/**
 * The observation seconds of a strike: from the launch, one per step, up to
 * the last one whose correction still lasts its shortest duration.
 * Parameter timing: The timing.
 * Returns: Film seconds, ascending, the launch first.
 * When the contact is not after the launch.
 */
export function observations(
  timing: IAutoMovieMotionHumanStrikingAim.ITiming,
): number[] {
  if (timing.impact <= timing.launch)
    throw new Error("A strike's contact comes after its launch");
  const last: number = timing.impact - timing.delay - timing.shortest;
  const out: number[] = [timing.launch];
  for (let k: number = 1; ; k++) {
    const t: number = timing.launch + k * timing.step;
    if (t > last + 1e-9) break;
    out.push(t);
  }
  return out;
}
