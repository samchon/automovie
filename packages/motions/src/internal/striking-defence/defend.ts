import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanDefend,
} from "@automovie/interface";
import { prepareStrikingDefence } from "./prepareStrikingDefence";

/** The staged defence law, with its named transition table and its preparation. */
export const defend: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDefend.IParams> =
  {
    name: "defend",
    interrupts: {
      punch: [
        {
          window: { start: "contact", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.12,
        },
      ],
      defend: [
        {
          window: { start: "contact", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.12,
        },
      ],
    },
    plan: prepareStrikingDefence,
  };
