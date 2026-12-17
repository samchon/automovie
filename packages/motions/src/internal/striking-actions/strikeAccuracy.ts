import type {
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { STRIKING_MISS } from "./STRIKING_MISS";

/** Select a strike's contact rule and its authored offset in the target plane. */
export function strikeAccuracy({
  at,
  accuracy,
  feint,
  technique,
}: IAutoMovieMotionHumanKick.IParams | IAutoMovieMotionHumanPunch.IParams): Pick<
  IAutoMovieMotionHumanWeapon.IStrike,
  "outcome" | "aim"
> {
  // A targetless kick names an extension even when a contact quality was
  // supplied. Only a feint interrupts that extension before full reach.
  const extend: boolean = at.kind === "none" &&
    (technique === "round" ||
    technique === "push");
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome =
    feint !== undefined
      ? { type: "feint", share: feint }
      : !extend && accuracy === "graze"
        ? { type: "graze" }
        : !extend && accuracy === "miss"
          ? { type: "miss", clearance: STRIKING_MISS }
          : at.kind === "person"
            ? { type: "stop" }
            : at.kind === "none"
              ? { type: "extend" }
              : { type: "land" };
  return typeof accuracy === "object"
    ? { outcome, aim: { x: accuracy.x, z: accuracy.z } }
    : { outcome };
}
