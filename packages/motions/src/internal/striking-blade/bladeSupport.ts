import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";

/** Take the pommel's end of the hilt with the other hand for a two-hand blade. */
export function bladeSupport<Instant extends string>(
  wield: IAutoMovieMotionHumanSword.IWield,
  start: Instant,
  time: Instant,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  if (wield.hands !== 2 || wield.blade === undefined) return [];
  const side: AutoMovieHumanSide =
    (wield.hand ?? "right") === "right" ? "left" : "right";
  return [
    AutoMovieMotionHumanGrip.on({
      target: { type: "site", entity: wield.blade, site: "grip" },
      side,
      along: 0,
      start,
      time,
    }),
  ];
}
