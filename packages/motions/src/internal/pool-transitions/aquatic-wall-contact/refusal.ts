import type { AutoMovieHumanoidBone } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Identify the specific body part that cannot make its declared contact.
 */
export function refusal(
  support: string | undefined,
  part: AutoMovieHumanoidBone,
  miss?: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "support",
    value: support,
    reason: `the displayed ${part} cannot hold its full contact on the pool wall${miss === undefined ? "" : ` (socket error ${(1000 * miss).toFixed(1)} mm)`}`,
    fix: "use a deeper or wider wall or adjust the swimmer's lane",
  });
}
