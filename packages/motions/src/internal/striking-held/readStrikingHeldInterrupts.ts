import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Allow an inertialized follow-up from the authored event while retaining the
 * grip.
 */
export function readStrikingHeldInterrupts(
  instant: string | number,
): IAutoMovieMotionHumanActionLaw["interrupts"] {
  return {
    any: [
      {
        window: { start: instant, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.15,
        keep: ["grip"],
      },
    ],
  };
}
