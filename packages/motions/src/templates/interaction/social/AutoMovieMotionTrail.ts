import type {
  IAutoMovieCoordinateReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { at } from "../../../internal/statement/at";
import { lasts } from "../../../internal/statement/lasts";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

/**
 * Follow-through along any ordered chain of coordinates, so each link trails the one ahead of it.
 *
 * Works on any rig: a person's trunk or arm, a horse's neck or tail, or a crane's boom, stick
 * and bucket. Each link emits a `type: "lag"` addition over the base motion without breaking any
 * contact or goal.
 */
export namespace AutoMovieMotionTrail {
  /** One trailing link in the chain. */
  export interface ILink {
    /** The coordinate that trails the link ahead of it. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Seconds behind the link ahead of it. Uses the chain's `delay` when absent.
     *
     * @minimum 0
     */
    readonly delay?: number;

    /** Share of the lag carried into this coordinate. Uses the chain's `factor` when absent. */
    readonly factor?: number;
  }

  /** What trails along the chain, and for how long. */
  export interface ITrail extends IAutoMovieMotionStart {
    /**
     * Ordered coordinates from the leading one to the trailing end. Each link after the first
     * trails the one before it.
     *
     * @minItems 2
     */
    readonly chain: readonly [IAutoMovieCoordinateReference, IAutoMovieCoordinateReference | ILink, ...(IAutoMovieCoordinateReference | ILink)[]];

    /**
     * Seconds by which each link trails the one ahead of it when a link states none.
     *
     * @minimum 0
     */
    readonly delay: number;

    /** Share of the lag carried into each link when a link states none. 1 when absent. */
    readonly factor?: number;

    /**
     * Seconds over which each lag grows at the begin and fades at the end. 0 when absent.
     *
     * @minimum 0
     */
    readonly ramp?: number;

    /** How long it trails. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Emit `type: "lag"` additions along an ordered chain of coordinates.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function trail(props: ITrail): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ chain, delay, factor = 1, ramp = 0, lasts: stays }) => {
        const { moments, end } = lasts("begin", stays);
        const [leader, ...followers] = chain;
        let ahead: IAutoMovieCoordinateReference = leader;
        return {
          moments,
          way: followers.map((entry, index): StatementDraft => {
            const link: ILink = "coordinate" in entry
              ? entry
              : { coordinate: entry };
            const led: IAutoMovieCoordinateReference = ahead;
            ahead = link.coordinate;
            return AutoMovieMotionPosture.layOver({
              id: `lag${index}`,
              location,
              from: at("begin"),
              lasts: end,
              ramp,
              law: { type: "lag", of: led, delay: link.delay ?? delay },
              on: [
                {
                  type: "coordinate",
                  coordinate: link.coordinate,
                  factor: link.factor ?? factor,
                },
              ],
            });
          }),
        };
      },
    );
  }
}
