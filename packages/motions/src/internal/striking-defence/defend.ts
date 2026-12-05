import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { readStrikingDefenceTelegraph } from "./readStrikingDefenceTelegraph";
import { prepareStrikingDefence } from "./prepareStrikingDefence";

/** The staged defence law, with its named transition table and its preparation. */
const name: AutoMovieMotionHumanActionName = "defend";

const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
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
};

export const defend = { name, interrupts, telegraph: readStrikingDefenceTelegraph, plan: prepareStrikingDefence };
