import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { leading } from "../../../internal/statement/leading";
import { meets } from "../../../internal/statement/meets";
import { returned } from "../../../internal/statement/returned";
import { stated } from "../../../internal/statement/stated";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * Exercises that are repeated for a number of times.
 *
 * A posture that is held, such as a plank, a wall sit, a hang from a bar or a stretch, is
 * `AutoMovieMotionContact.bear`.
 */
export namespace AutoMovieMotionWorkout {
  /** A set of repetitions. */
  export interface IWorkout extends IAutoMovieMotionStart {
    /** When the body stands as the first repetition begins, counted from the begin. Absent, it does so already. */
    readonly arrives?: AutoMovieMotionWhen;

    /**
     * What stays joined from `starts` until `worked`: hands on a bar, a bar on a back, a trunk
     * on a bench, feet on pedals. A weight that is held longer has an act of its own.
     */
    readonly holds: readonly IAutoMovieMotionJoin[];

    /**
     * The repetitions: the positions between which the body goes, what touches in each pass
     * alone, and the joints of a machine. An exercise that changes sides has a part for each side.
     */
    readonly set: Omit<AutoMovieMotionPassage.IRepeat, keyof IAutoMovieMotionStart>;

    /** Where ends go then, counted from `worked`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /**
     * What bears the body in the whole act, and how it stands at `starts`. An end that leaves
     * the ground in a pass is a contact of `set` and no bearing.
     */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Take a start position and go through a set of repetitions.
   *
   * Squats, lunges, presses, rows, pull-ups, push-ups, crunches, jumping jacks and work at a
   * machine are this act with other positions, holds and bearings. A rope that is turned under
   * the feet is a joint of the set, and `AutoMovieMotionReach.apart` keeps the feet out of it.
   *
   * @returns The act with the moments `begin`, `starts`, `worked` and `end`. A position `low`
   *   comes at the moments `way/set/way/low0`, `way/set/way/low1` and so on.
   */
  export function workout(props: IWorkout): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ arrives, holds, set, returns, stance }) => {
      const back = returned(location, at("worked"), returns);
      return {
        moments: [...meets("starts", arrives, null).moments, after("worked", at("way/set/end"), 0), back.end],
        lasting: borne(stance, at("end")),
        way: [
          ...holds.map((
            join: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft => AutoMovieMotionContact.hold(stated({
            ...join, id: `holds${index}`, location, from: at("begin"), arrives: arrives === undefined ? undefined : at("starts"), lasts: at("worked"), stance: UNSTATED,
          }))),
          AutoMovieMotionPassage.repeat({ ...set, id: "set", location, from: at("starts") }),
          ...stood(leading("starts", arrives, at("worked")), at("starts"), stance),
          ...back.way,
        ],
      };
    });
  }
}
