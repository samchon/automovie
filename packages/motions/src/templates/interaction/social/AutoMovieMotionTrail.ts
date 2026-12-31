import type {
  IAutoMovieCoordinateReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { labelled } from "../../../internal/statement/labelled";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

const { act, at, lasts } = labelled("Trail");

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
    readonly delay?: IAutoMovieStagingNumber;

    /** Share of the lag carried into this coordinate. Uses the chain's `factor` when absent. */
    readonly factor?: IAutoMovieStagingNumber;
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
    readonly delay: IAutoMovieStagingNumber;

    /** Share of the lag carried into each link when a link states none. 1, the whole lag. */
    readonly factor: IAutoMovieStagingNumber;

    /**
     * Seconds over which each lag grows at the begin and fades at the end. 0, it is whole at once.
     *
     * @minimum 0
     */
    readonly ramp: IAutoMovieStagingNumber;

    /** How long it trails. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Emit `type: "lag"` additions along an ordered chain of coordinates.
   *
   * @returns The act with `begin` and, for a finite duration, `end`.
   */
  export function trail(props: ITrail): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ chain: [leader, ...followers], delay: lag, factor: share, ramp: fade, lasts: stays }) => {
        const { moments, end } = lasts("begin", stays);
        const delay = sharedNumber("@Trail/delay", lag);
        const factor = sharedNumber("@Trail/factor", share);
        const ramp = sharedNumber("@Trail/ramp", fade);
        const way: StatementDraft[] = [];
        let previous = leader;
        for (const [index, entry] of followers.entries()) {
          const link: ILink = "coordinate" in entry ? entry : { coordinate: entry };
          const { coordinate, delay: seconds = delay, factor: amount = factor } = link;
          way.push(AutoMovieMotionPosture.layOver({
            id: `lag${index}`,
            location,
            from: at("begin"),
            lasts: end,
            ramp,
            law: { type: "lag", of: previous, delay: seconds },
            on: [{ type: "coordinate", coordinate, factor: amount }],
          }));
          previous = coordinate;
        }
        return { moments, way };
      },
    );
  }
}
