import type { IAutoMovieMotionClock, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { motionClock } from "../../phase-clock/motionClock";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Place the catch phases around the flight's contact, on the action clock,
 * the give lasting the catcher's own give time.
 * Scale the moving spans by the effective tempo. Keep the anticipatory
 * lead and final hold in seconds.
 */
export function prepareCatchClock(
  contact: number,
  travel: number,
  tempo: number,
  anchor: string,
  give: number,
): IAutoMovieResult<IAutoMovieMotionClock, IAutoMovieMotionError, null> {
  const precontact: number = contact - 0.1;
  if (precontact < 0)
    return refuseHumanMotion({
      kind: "base",
      axis: "partner",
      value: anchor,
      reason: `the catch starts ${(-precontact).toFixed(2)} s too late to prepare`,
      fix: "start the catch at least 0.1 s before the object arrives: with the throw, or cut from the thrower's own throw at its release",
    });
  const reach: number = Math.max(0, contact - travel * tempo);
  const secured: number = contact + give * tempo;
  const held: number = secured + 0.4 * tempo;
  return { success: true, value: motionClock(held + 0.6, [
    { name: "reach", time: reach },
    { name: "prepare", time: Math.max(reach, precontact) },
    { name: "contact", time: contact },
    { name: "secured", time: secured },
    { name: "held", time: held },
  ]) };
}
