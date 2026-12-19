import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyPlace,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { declareWardrobeCollar } from "./declareWardrobeCollar";

/** Lay the held jacket's wear socket on the performer's own collar, from the hand that holds it. */
export function declareJacketSeat<const Instant extends string>({
  prop,
  hand,
  start,
  worn,
  end,
}: AutoMovieMotionHumanWardrobe.IJacketSeat<Instant>): IAutoMovieMotionHumanOperand<Instant> {
  return actWithHolder(prop, hand, (side): IAutoMovieMotionHumanPartCustodyPlace<Instant> => ({
    type: "custodyPlace",
    props: {
      prop,
      side,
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
  }));
}
