import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";

/** The held weapon's line from its grip to its point, and the edge beside it. */
export function bladeAxis(
  wield: IAutoMovieMotionHumanSword.IWield,
): IAutoMovieMotionHumanEffector.IAxis {
  return {
    from: "grip",
    to: wield.tip ?? "point",
    edge: wield.edge ?? "edge",
  };
}

/** Name a point along the held blade, or the bare palm without one. */
export function bladePoint(
  wield: IAutoMovieMotionHumanSword.IWield,
  along: number,
): IAutoMovieMotionHumanEffector {
  return wield.blade === undefined
    ? { type: "hand", side: wield.hand ?? "right", surface: "palm" }
    : { type: "held", prop: wield.blade, axis: bladeAxis(wield), along };
}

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
