import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { outward } from "../../../internal/statement/outward";
import { FEET } from "../../../internal/whole-body/FEET";
import { beat } from "../../../internal/whole-body/beat";
import { bendsOf } from "../../../internal/whole-body/bendsOf";
import { limbsBent } from "../../../internal/whole-body/limbsBent";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { tilted } from "../../../internal/whole-body/tilted";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

/**
 * A person sits down on a seat behind them and rises from it, with both feet where they stand.
 *
 * The seat says how low the body comes and where it rests, so a stool, a bench and a sofa are the
 * same act. The body declares the sites of a person: `seat`, soles, heels and toe pads, and the
 * link `chest`.
 */
export namespace AutoMovieMotionSeat {
  /** What both ways share. */
  export interface ISeat extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Where the seat of the body rests, with `+Y` up and `+Z` the way a sitter looks. */
    readonly on: IAutoMovieFrameReference;
  }

  /** Sitting down onto a seat. */
  export interface ISit extends ISeat {
    /** Authored beat durations for lowering toward the seat and settling onto it. */
    readonly seconds: {
      readonly lowers: AutoMovieMotionWhen;
      readonly sits: AutoMovieMotionWhen;
    };

    /** Legs by which the chest is ahead of the hips while seated, negative when leaning back. 0 when absent. */
    readonly leans?: number;
  }

  /** Rising from a seat to standing. */
  export interface IRise extends ISeat {
    /** Authored beat durations for gathering forward, rising off the seat, and coming to a stand. */
    readonly seconds: {
      readonly gathers: AutoMovieMotionWhen;
      readonly rises: AutoMovieMotionWhen;
      readonly stands: AutoMovieMotionWhen;
    };

    /** Legs by which the chest comes ahead of the seat at `gathers` to bring weight over the feet. */
    readonly gatherLean: number;

    /** Legs by which the chest is ahead of the feet at `rises`. */
    readonly riseLean: number;
  }

  /**
   * Bend over the feet, and come down on the seat. The body stays on it to the end of the staging.
   * If the descent is called off, the feet still bear the body until the planned arrival.
   *
   * @returns The act with the moments `begin`, `lowers`, `sits` and `end`.
   */
  export function sit(
    { body, on, seconds, leans = 0, ...start }: ISit,
  ): IAutoMovieStagingGroup {
    const { chestAt } = standsOn({ body, stood: start.from });
    const { leg, legs } = limbsOf(body);
    const spreads = spreadsOf(body);
    const descent = AutoMovieMotionPassage.course({
      ...start,
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "lowers" }],
      beats: [
        beat("lowers", seconds.lowers, {
          root: { frame: onPart(body), in: on, facing: 0, spread: spreads.hips },
          named: [halfWay(body, on, start.from), chestAt(legs({ z: 0.13 }))],
          sets: "begin",
        }),
        beat("sits", seconds.sits, {
          root: over(body, on),
          named: [
            {
              frame: onPart(body, "chest"),
              in: on,
              place: { x: 0, z: leg(leans) },
              spread: spreads.chest,
            },
          ],
        }),
      ],
      contacts: [
        {
          a: on,
          b: onPart(body, "seat"),
          hold: SEATED,
          from: "sits",
          to: null,
          sets: "lowers",
        },
        ...feet(body, start.from),
      ],
    });
    if (start.until === undefined) return descent;
    // The cut ends every contact in the way. Keep only the standing places
    // between the interruption and the planned handover to the seat.
    const [first, ...rest] = feet(body, at("begin")).map(({ a, b, hold }) => ({
      a,
      b,
      hold,
    }));
    const footing = AutoMovieMotionContact.bear({
      id: "footing",
      location: start.location,
      from: outward(start.until),
      until: at("sits"),
      ends: [first!, ...rest],
      lasts: null,
      balanced: [],
      pose: UNSTATED,
    });
    return { ...descent, statements: [...descent.statements, footing] };
  }

  /**
   * Bring the trunk over the feet, leave the seat and stand.
   *
   * @returns The act with the moments `begin`, `gathers`, `rises`, `stands` and `end`.
   */
  export function rise(
    { body, on, seconds, gatherLean, riseLean, ...start }: IRise,
  ): IAutoMovieStagingGroup {
    const { from } = start;
    const { leg } = limbsOf(body);
    const spreads = spreadsOf(body);
    const feetUnder: IAutoMovieFrameReference = underFeet(body, from);
    const trunk = (z: number): IAutoMovieMotionPlacing => ({
      frame: onPart(body, "chest"),
      in: feetUnder,
      place: { x: 0, z: leg(z) },
      spread: spreads.chest,
    });
    return AutoMovieMotionPassage.course({
      ...start,
      balanced: [{ bodies: [bodyOf.id(body)], from: "gathers", to: null }],
      beats: [
        beat("gathers", seconds.gathers, {
          named: [
            {
              frame: onPart(body, "chest"),
              in: on,
              place: { x: 0, z: leg(gatherLean) },
              spread: spreads.chest,
            },
          ],
          sets: "begin",
        }),
        beat("rises", seconds.rises, {
          named: [trunk(riseLean)],
        }),
        beat("stands", seconds.stands, {
          root: {
            frame: onPart(body),
            in: feetUnder,
            place: { x: 0, z: 0 },
            facing: 0,
            spread: spreads.hips,
          },
          named: [trunk(0)],
          bends: bendsOf(body, limbsBent({ knee: 0 })),
        }),
      ],
      contacts: [
        {
          a: on,
          b: onPart(body, "seat"),
          hold: SEATED,
          from: "begin",
          to: "gathers",
          sets: null,
        },
        ...feet(body, from),
      ],
    });
  }
}

/** The hips over the seat, as far down as it lets them come. */
function over(
  body: IAutoMovieMotionBody,
  on: IAutoMovieFrameReference,
): IAutoMovieMotionPlacing {
  return {
    frame: onPart(body),
    in: on,
    place: { x: 0, z: 0 },
    facing: 0,
    spread: spreadsOf(body).hips,
  };
}

/** The seat skin on its way down, two thirds of the way to the seat. */
function halfWay(
  body: IAutoMovieMotionBody,
  on: IAutoMovieFrameReference,
  stood: IAutoMovieInstantReference,
): IAutoMovieMotionPlacing {
  const seat = onPart(body, "seat");
  return {
    frame: seat,
    in: {
      type: "between",
      members: [
        { frame: held(seat, stood), weight: 0.35 },
        { frame: on, weight: 0.65 },
      ],
    },
    place: { x: 0, y: 0, z: 0 },
    spread: spreadsOf(body).going,
  };
}

/** Both feet stay where they are to the end. */
function feet(
  body: IAutoMovieMotionBody,
  stood: IAutoMovieInstantReference,
): readonly AutoMovieMotionPassage.ICourse.IContact[] {
  const { footing } = standsOn({ body, stood });
  return FEET.map((part) =>
    footing(part, {}, { from: "begin", to: null, sets: null }),
  );
}

/** The pelvis tips over the seat bones as the trunk leans. */
const SEATED: IAutoMovieDirections = {
  ...tilted(50),
  x: ZERO,
  y: ZERO,
  z: ZERO,
  turnY: bounded(20),
};
