import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { comes } from "../../../internal/statement/comes";
import { labelled } from "../../../internal/statement/labelled";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

const { act, at, borne, lasts, leading } = labelled("Juggling");

/** Things that are thrown and caught in a pattern. */
export namespace AutoMovieMotionJuggling {
  /** A hold that says how it takes a thing that flies in. `over: 0` takes it at once, and more seconds let the rest of its place and speed run out. */
  export interface ICatch extends IAutoMovieMotionJoin {
    readonly begin: NonNullable<IAutoMovieMotionJoin["begin"]>;
  }

  /** A pattern of throws and catches. */
  export interface IJuggle extends IAutoMovieMotionStart {
    /** What holds each thing until `thrown`. Both sites face each other. */
    readonly before: readonly IAutoMovieMotionJoin[];

    /** When the pattern begins, counted from the begin. */
    readonly prepares: AutoMovieMotionWhen;

    /**
     * One pass of the pattern and how often it comes. Each touch is the time in which an end
     * holds a thing, from the catch to the throw. Between two touches the thing flies, and its
     * speed at the throw follows from the place and the time of the next catch.
     *
     * A thing that an end holds as the pass begins is held again as it ends, or `after` takes it.
     */
    readonly pattern: Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart | "touches"> & {
      readonly touches: readonly (AutoMovieMotionReach.IRepeat.ITouch & ICatch)[];
    };

    /** What holds each thing from `caught` on. Both sites face each other. Empty, the last throws are not caught here. */
    readonly after: readonly ICatch[];

    /** How long it is held then. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** What bears the body in the whole act, and how it stands at `thrown`. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Throw things from end to end so that each comes back in its turn.
   *
   * Any number of things and ends do, also those of two bodies that pass to each other.
   *
   * @returns The act with the moments `begin`, `thrown`, at which the first pass begins, `caught`,
   *   at which the last one is over, and `end` only when `lasts` is finite.
   */
  export function juggle(props: IJuggle): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { before, prepares, pattern, after: held, lasts: stays, stance },
    ) => {
      const { moments, end } = lasts("caught", stays);
      return {
        moments: [comes("thrown", at("begin"), prepares), after("caught", at("way/pattern/end"), 0), ...moments],
        lasting: borne(stance, end),
        way: [
          ...before.map((
            join: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.rest({ ...join, id: `before${index}`, location, from: at("begin"), lasts: at("thrown"), stance: UNSTATED })),
          AutoMovieMotionReach.repeat({ ...pattern, id: "pattern", location, from: at("thrown") }),
          ...held.map((
            join: ICatch,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.rest({ ...join, id: `after${index}`, location, from: at("caught"), lasts: end, stance: UNSTATED })),
          ...stood(leading("thrown", prepares, at("caught")), at("thrown"), stance),
        ],
      };
    });
  }
}
