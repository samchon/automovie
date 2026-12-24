import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { after } from "./after";
import { at } from "./at";
import { comes } from "./comes";
import { lasts } from "./lasts";

/** The moments of an act that comes to something and stays: `begin`, then `name`, then `end`. */
export function meets(
  name: string,
  arrives: AutoMovieMotionWhen | undefined,
  stays: AutoMovieMotionWhen | null,
): { readonly moments: readonly Omit<IAutoMovieStagingInstant, "location">[]; readonly end: IAutoMovieInstantReference | null } {
  const { moments, end } = lasts(name, stays);
  return {
    end,
    moments: [
      arrives === undefined
        ? after(name, at("begin"), 0)
        : comes(name, at("begin"), arrives),
      ...moments,
    ],
  };
}
