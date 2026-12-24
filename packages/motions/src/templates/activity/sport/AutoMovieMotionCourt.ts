import type {
  IAutoMovieFrameBetween,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { leading } from "../../../internal/statement/leading";
import { meets } from "../../../internal/statement/meets";
import { stated } from "../../../internal/statement/stated";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionSocial } from "../../interaction/social/AutoMovieMotionSocial";

/**
 * Play of bodies against each other on a field.
 *
 * Passes, shots and rebounds are acts of `AutoMovieMotionThrowing`, a dribble is
 * `AutoMovieMotionJuggling.juggle` with the ground as one of the touches, and a screen or a
 * body that boxes another one out is `AutoMovieMotionContact.bear`.
 */
export namespace AutoMovieMotionCourt {
  /** A body that guards something against another one. */
  export interface IGuard
    extends
      IAutoMovieMotionStart,
      Omit<AutoMovieMotionReach.ITarget, "target"> {
    /**
     * Between which frames the guard stays, such as the opponent and the basket. Weights say
     * how near to each.
     *
     * @minItems 2
     */
    readonly between: readonly [IAutoMovieFrameBetween.IMember, IAutoMovieFrameBetween.IMember, ...IAutoMovieFrameBetween.IMember[]];

    /** When the guard is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long the guard follows. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** The steps with which the guard goes along, from the begin on. `null`, further statements say them, or nobody steps. */
    readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> | null;

    /** What else is held against the opponent, such as a hand toward the ball, counted from the begin. */
    readonly raises: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What watches from `arrival` on. */
    readonly looks: readonly AutoMovieMotionSocial.IAttends[];

    /** What bears the guard where no step does, and how the guard stands at `arrival`. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Stay between an opponent and what is guarded, wherever the opponent goes.
   *
   * A goalkeeper who shifts between the ball and the goal, and a dog that keeps a sheep from a
   * gate, are this act too. The guard follows without delay. One who reacts late has a law of the
   * type `lag` laid over the joints with `AutoMovieMotionPosture.layOver`.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`. A guard to the end of the
   *   staging has no `end`.
   */
  export function guard(props: IGuard): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { end: guards, hold, approach, stiffness, by, rank, between, arrives, lasts: stays, steps, raises, looks, stance },
    ) => {
      const { moments, end } = meets("arrival", arrives, stays);
      return {
        moments,
        lasting: borne(stance, end),
        way: [
          AutoMovieMotionReach.bring(stated({
            id: "stays", location, from: at("begin"), end: guards, target: { type: "between" as const, members: between }, hold, approach, stiffness, by, rank,
            arrives: at("arrival"), stays: end, stance: UNSTATED,
          })),
          ...stood(leading("arrival", arrives, end), at("arrival"), stance),
          ...(steps === null ? [] : [AutoMovieMotionPassage.steps({ ...steps, id: "steps", location, from: at("begin") })]),
          ...raises.map((
            place: AutoMovieMotionReach.IThrough.IPlace,
            index: number,
          ): StatementDraft => brought(`raises${index}`, location, at("begin"), place, end)),
          ...looks.map((
            look: AutoMovieMotionSocial.IAttends,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: at("arrival"), lasts: end })),
        ],
      };
    });
  }
}
