import type {
  IAutoMovieStagingAddition,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { act } from "../../internal/statement/act";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

/**
 * A body that gives way for a moment and comes back.
 *
 * How far it goes is stated, and no force is asked for. For loose things that a force really
 * carries, such as cloth or a floating object, there is `AutoMovieMotionForce`.
 */
export namespace AutoMovieMotionYield {
  /** What gives way, how far and for how long. */
  export interface IYield extends IAutoMovieMotionStart {
    /**
     * The frames and joints that give way, each with its size when it is farthest. One with a
     * `delay` follows the others, as a trunk follows a shoulder.
     */
    readonly on: IAutoMovieStagingAddition["on"];

    /** When it is farthest, counted from the begin, more than 0. */
    readonly rises: AutoMovieMotionWhen;

    /** How long it stays there, more than 0. `null`, it comes back at once. */
    readonly holds: AutoMovieMotionWhen | null;

    /** When it is back, counted from there, more than 0. */
    readonly returns: AutoMovieMotionWhen;
  }

  /**
   * Give way by a stated size and come back, over whatever else the body does.
   *
   * The recoil of a weapon in the hands, a shove that the feet bear, a gust, a bump under a wheel
   * and a branch on which a bird lands are other frames, sizes and times. It breaks no contact
   * and no wish. A body that has to step after its weight needs an act of its own.
   *
   * @returns The act with the moments `begin`, `given`, `leaves` and `end`. Each follower
   *   reaches all four moments later by its delay, including the return.
   */
  export function give(props: IYield): IAutoMovieStagingGroup {
    return act(props, ({ on, rises, holds, returns }) => {
      // A target delay moves the law alone. Move its interval with it so the return fits.
      const giveAt = (
        id: string,
        targets: IYield["on"],
        delay?: IYield["on"][number]["delay"],
      ): StatementDraft => ({
        type: "addition",
        id,
        during: during(at("begin", delay), at("end", delay)),
        on: targets,
        ramp: 0,
        law: {
          type: "keys",
          curve: {
            keys: [
              { at: at("begin", delay), value: 0 },
              { at: at("given", delay), value: 1 },
              ...(holds === null ? [] : [{ at: at("leaves", delay), value: 1 }]),
              { at: at("end", delay), value: 0 },
            ],
          },
        },
      });
      return {
        moments: [
          comes("given", at("begin"), rises),
          holds === null ? after("leaves", at("given"), 0) : comes("leaves", at("given"), holds),
          comes("end", at("leaves"), returns),
        ],
        way: on.some(({ delay }) => delay !== undefined)
          ? on.map(({ delay, ...target }, i) => giveAt(i === 0 ? "gives" : `gives${i}`, [target], delay))
          : [giveAt("gives", on)],
      };
    });
  }
}
