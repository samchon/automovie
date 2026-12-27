import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { ILabelled } from "./ILabelled";
import type { IOwnNames } from "./IOwnNames";
import { after } from "./after";
import { comes } from "./comes";
import { lasts } from "./lasts";

/** The moments of an act that comes to something and stays: `begin`, then `name`, then `end`. */
export function meets(
  name: string,
  arrives: AutoMovieMotionWhen | undefined,
  stays: AutoMovieMotionWhen | null,
  own: IOwnNames,
): ILabelled.IMoments {
  const { moments, end } = lasts(name, stays, own);
  return {
    end,
    moments: [
      arrives === undefined
        ? after(name, own.at("begin"), 0)
        : comes(name, own.at("begin"), arrives),
      ...moments,
    ],
  };
}
