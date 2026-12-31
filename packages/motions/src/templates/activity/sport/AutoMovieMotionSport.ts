import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { labelled } from "../../../internal/statement/labelled";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { AutoMovieMotionStriking } from "../striking/AutoMovieMotionStriking";

const { act, at } = labelled("Sport", "SportWay");

/**
 * Things that are hit so that they fly.
 *
 * To wait for a ball, to address one or to crouch at a start is `AutoMovieMotionContact.bear`.
 * Courses over changing contacts, such as a start, a high jump, a slide or a dive, are
 * `AutoMovieMotionPassage.course`.
 */
export namespace AutoMovieMotionSport {
  /** A thing that is hit. */
  export interface IImplementHit extends AutoMovieMotionStriking.IBlow {
    /** The frame of the thing that flies, such as its middle. */
    readonly struck: IAutoMovieFrameReference;

    /**
     * How it leaves. What hits it keeps its own `speed`, so state one that both masses and their
     * materials turn into this leaving. The report warns of the difference.
     */
    readonly leaves: AutoMovieMotionStrike.ILeavesSpeed | AutoMovieMotionStrike.ILeavesPlace;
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
  export function implementHit({ until, ...props }: IImplementHit): IAutoMovieStagingGroup {
    const { location } = props;
    const cut = until === undefined ? {} : { until: sharedMoment("@Sport/cut", until) };
    return act({ ...props, ...cut }, ({ struck, leaves, goes, ...blow }) => ({
      moments: [
        ...["turn", "contact", "finish", "end"].map((name) =>
          after(name, at(`hits/${name}`), 0),
        ),
        ...(leaves.type === "place" ? [after("arrival", at("way/sends/end"), 0)] : []),
      ],
      lasting: [
        // Keep the course and its beats at the same level as the hit.
        ...(goes === null ? [] : [AutoMovieMotionPassage.course({
          ...goes, id: "goes", location, from: at("begin"),
        })]),
        AutoMovieMotionStriking.blow({
          ...blow, id: "hits", location, from: at("begin"), goes: null,
        }),
      ],
      way: [
        AutoMovieMotionStrike.send({
          id: "sends",
          location,
          from: at("contact"),
          thing: struck,
          leaves,
        }),
      ],
    }));
  }
}
