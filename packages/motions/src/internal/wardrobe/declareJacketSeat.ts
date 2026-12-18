import type {
  IAutoMovieMotionHumanPartCustodyPlace,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { declareWardrobeCollar } from "./declareWardrobeCollar";

/** Lay the held jacket's wear socket on the performer's own collar. */
export function declareJacketSeat<const Instant extends string>({
  prop,
  hand = "right",
  start,
  worn,
  end,
}: AutoMovieMotionHumanWardrobe.IJacketSeat<Instant>): IAutoMovieMotionHumanPartCustodyPlace<Instant> {
  return {
    type: "custodyPlace",
    props: {
      prop,
      side: hand,
      target: {
        type: "wear",
        on: { type: "link", link: "chest" },
        seat: declareWardrobeCollar(),
      },
      via: "wear",
      setback: 0,
      recourse: [],
      start,
      time: worn,
      end,
    },
  };
}
