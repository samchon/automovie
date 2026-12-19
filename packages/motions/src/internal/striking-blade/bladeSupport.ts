import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { actWithHand } from "../guard-pose/actWithHand";
import { bladeHand } from "./bladeHand";

/** Take the pommel's end of the hilt with the other hand for a two-hand blade. */
export function bladeSupport<Instant extends string>(
  wield: IAutoMovieMotionHumanSword.IWield,
  start: Instant,
  time: Instant,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  const { blade }: IAutoMovieMotionHumanSword.IWield = wield;
  if (wield.hands !== 2 || blade === undefined) return [];
  return [
    actWithHand(bladeHand(wield), (side) =>
      AutoMovieMotionHumanGrip.on({
        target: { type: "site", entity: blade, site: "grip" },
        side: AutoMovieMotionHumanDominance.other(side),
        along: 0,
        start,
        time,
      }),
    ),
  ];
}
