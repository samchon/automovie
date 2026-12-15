import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { motionClockResult } from "../../phase-clock/motionClockResult";

/**
 * Place the catch phases around the flight's contact, on the action clock,
 * the give lasting the catcher's own give time.
 * Scale the moving spans by the effective tempo. Keep the anticipatory
 * lead and final hold in seconds. A reach timed to preparation reserves the
 * full lead for the incoming ball without moving the interception.
 */
export function prepareCatchClock(
  contact: number,
  travel: number,
  tempo: number,
  anchor: string,
  give: number,
  arrive: "contact" | "prepare" = "contact",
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
  const arrival: number = arrive === "prepare" ? precontact : contact;
  const reach: number = Math.max(0, arrival - travel * tempo);
  const secured: number = contact + give * tempo;
  const held: number = secured + 0.4 * tempo;
  return motionClockResult(held + 0.6, [
    { name: "reach", time: reach },
    { name: "prepare", time: Math.max(reach, precontact) },
    { name: "contact", time: contact },
    { name: "secured", time: secured },
    { name: "held", time: held },
  ]);
}
