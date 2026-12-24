import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import type { IAutoMovieMotionBearing } from "../../../primitives/act/IAutoMovieMotionBearing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** Repeated work with a tool that a statement of the author holds. */
export namespace AutoMovieMotionToolUse {
  /** A tool that works in strokes. */
  export interface IUseTool extends IAutoMovieMotionStart {
    /** Where the working frame of the tool is when the first stroke begins. */
    readonly ready: AutoMovieMotionReach.IThrough.IPlace;

    /**
     * The stroke: the places of the working frame, what it touches, its period and how
     * often. A tilt, a twist, a way to and fro and a closed curve are places with other
     * directions. The last place is that of `ready` for strokes that are all alike.
     */
    readonly stroke: Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart>;

    /** What bears the body. Empty where a statement of the author does. */
    readonly bearings: readonly IAutoMovieMotionBearing[];

    /** Where the tool goes then, counted from `done`. `null`, further statements or nobody say it. */
    readonly returns: AutoMovieMotionReach.IThrough.IPlace | null;
  }

  /**
   * Come to the work, repeat a stroke and go back: hammer, saw, stir, wipe, screw.
   *
   * @returns The act with the moments `begin`, `ready`, `done` and `end`. Its strokes are
   *   the cycle `way/works/way/pass`.
   */
  export function useTool(props: IUseTool): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ ready, stroke, bearings, returns }) => ({
      moments: [
        after("ready", at("way/comes/arrival"), 0), after("done", at("way/works/end"), 0),
        after("end", returns === null ? at("done") : at("way/returns/arrival"), 0),
      ],
      lasting: borne(bearings, at("end")),
      way: [
        brought("comes", location, at("begin"), ready),
        AutoMovieMotionReach.repeat({ ...stroke, id: "works", location, from: at("comes/arrival") }),
        ...(returns === null ? [] : [brought("returns", location, at("works/end"), returns)]),
      ],
    }));
  }
}
