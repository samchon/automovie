import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../primitives/target/AutoMovieMotionStrike";
import type { AutoMovieMotionStriking } from "../../templates/activity/striking/AutoMovieMotionStriking";
import type { IActParts } from "./IActParts";
import type { StatementDraft } from "./StatementDraft";
import { after } from "./after";
import { at } from "./at";
import { brought } from "./brought";
import { returned } from "./returned";

/**
 * A blow of a whole body: its way, the blow with or without a held thing, the ends that are kept
 * up meanwhile and those that go back.
 *
 * @param given What the author gave, as it reads from inside the act.
 * @returns The parts of an act with the moments `turn`, `contact`, `finish` and `end`.
 */
export function delivered(
  location: IAutoMovieCompilerLocation,
  { grips: [grip, ...grips], holds, goes, raises, returns, ...blow }: Omit<AutoMovieMotionStriking.IBlow, "id" | "location">,
): Required<IActParts> {
  const back = returned(location, at("finish"), returns);
  const strikes: AutoMovieMotionStrike.IStrike = {
    ...blow,
    id: "hits",
    location,
    from: at("begin"),
  };
  return {
    moments: [...(["turn", "contact"] as const).map((name): StatementDraft => after(name, at(`hits/${name}`), 0)), after("finish", at("hits/end"), 0), back.end],
    // A blow that is called off still stands and holds its thing, and what may meet still does.
    lasting: [
      ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") })]),
      grip === undefined ? AutoMovieMotionStrike.strike(strikes) : AutoMovieMotionStrike.swing({ ...strikes, grips: [grip, ...grips], holds }),
    ],
    way: [
      ...raises.map((
        place: AutoMovieMotionReach.IThrough.IPlace,
        index: number,
      ): StatementDraft => brought(`raises${index}`, location, at("begin"), place, at("end"))),
      ...back.way,
    ],
  };
}
