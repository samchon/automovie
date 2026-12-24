import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { returned } from "../../../internal/statement/returned";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import type { AutoMovieMotionThrowing } from "./AutoMovieMotionThrowing";

/**
 * Things that are hit so that they fly.
 *
 * To wait for a ball, to address one or to crouch at a start is `AutoMovieMotionContact.bear`.
 * Courses over changing contacts, such as a start, a high jump, a slide or a dive, are
 * `AutoMovieMotionPassage.course`.
 */
export namespace AutoMovieMotionSport {
  /** A thing that is hit. */
  export interface IImplementHit extends Omit<AutoMovieMotionStrike.IStrike, "speed"> {
    /** What holds the implement from the begin on. Empty where a foot, a head or a hand hits. */
    readonly grips: readonly IAutoMovieMotionJoin[];

    /** Until when the implement is held. `null`, to the end of the staging. */
    readonly holds: IAutoMovieInstantReference | null;

    /** The frame of the thing that flies, such as its middle. */
    readonly struck: IAutoMovieFrameReference;

    /** How it leaves. The speed of what hits it follows from this, from both masses and from their materials. */
    readonly leaves: AutoMovieMotionStrike.ILeavesSpeed | AutoMovieMotionStrike.ILeavesPlace;

    /**
     * How the body goes from the begin on, as for a throw: a run-up, a stride, a split step or a jump.
     * `null`, the bearings alone bear it.
     */
    readonly goes: AutoMovieMotionThrowing.IGoes | null;

    /** Where ends go when the swing has run out, counted from `finish`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /**
   * Hit a thing so that it leaves with a speed or reaches a place.
   *
   * A drive, a putt, a bat, a forehand, a backhand, a smash, a volley, a stick, a mallet from the
   * back of a horse, a kick, a header and a spike are other ends, turning points and speeds. A
   * serve is a toss, which is `AutoMovieMotionThrowing.throwObject`, and then this act. A ball
   * that is trapped with the chest or the thigh leaves with a small speed. A swing that misses,
   * or that is held back, meets nothing, so it is `AutoMovieMotionStrike.swing` alone.
   *
   * @returns The act with the moments `begin`, `turn`, `contact`, `finish`, `end`, and
   *   `arrival` where the thing reaches a place. A beat `high` of `goes` comes at `goes/high`.
   */
  export function implementHit(props: IImplementHit): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ grips: [grip, ...grips], holds, struck, leaves, goes, returns, ...blow }) => {
      const back = returned(location, at("finish"), returns);
      const strikes: AutoMovieMotionStrike.IStrike = { ...blow, id: "hits", location, from: at("begin"), speed: null };
      return {
        moments: [
          ...(["turn", "contact"] as const).map((name): StatementDraft => after(name, at(`hits/${name}`), 0)), after("finish", at("hits/end"), 0),
          ...(leaves.type === "place" ? [after("arrival", at("way/sends/end"), 0)] : []), back.end,
        ],
        // A hit that is called off still stands and holds its implement, and what may meet still does.
        lasting: [
          ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") })]),
          grip === undefined ? AutoMovieMotionStrike.strike(strikes) : AutoMovieMotionStrike.swing({ ...strikes, grips: [grip, ...grips], holds }),
        ],
        way: [AutoMovieMotionStrike.send({ id: "sends", location, from: at("contact"), thing: struck, leaves }), ...back.way],
      };
    });
  }
}
