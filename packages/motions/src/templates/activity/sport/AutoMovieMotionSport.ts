import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { delivered } from "../../../internal/statement/delivered";
import { labelled } from "../../../internal/statement/labelled";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import type { AutoMovieMotionStriking } from "../striking/AutoMovieMotionStriking";

const own = labelled("Sport");
const { act, at } = own;

/**
 * Things that are hit so that they fly.
 *
 * To wait for a ball, to address one or to crouch at a start is `AutoMovieMotionContact.bear`.
 * Courses over changing contacts, such as a start, a high jump, a slide or a dive, are
 * `AutoMovieMotionPassage.course`.
 */
export namespace AutoMovieMotionSport {
  /** A thing that is hit. */
  export interface IImplementHit extends Omit<
    AutoMovieMotionStriking.IBlow,
    "speed"
  > {
    /** The frame of the thing that flies, such as its middle. */
    readonly struck: IAutoMovieFrameReference;

    /** How it leaves. The speed of what hits it follows from this, from both masses and from their materials. */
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
  export function implementHit(props: IImplementHit): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ struck, leaves, ...blow }) => {
      const { moments, lasting, way } = delivered(
        location,
        { ...blow, speed: null },
        own,
      );
      return {
        moments: [
          ...moments,
          ...(leaves.type === "place" ? [after("arrival", at("way/sends/end"), 0)] : []),
        ],
        lasting,
        way: [
          AutoMovieMotionStrike.send({
            id: "sends",
            location,
            from: at("contact"),
            thing: struck,
            leaves,
          }),
          ...way,
        ],
      };
    });
  }
}
