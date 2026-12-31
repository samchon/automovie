import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { standingAt } from "../../../internal/locomotion/standingAt";
import { PASSAGE } from "../../../internal/statement/PASSAGE";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { FEET } from "../../../internal/whole-body/FEET";
import { beat } from "../../../internal/whole-body/beat";
import { bendsOf } from "../../../internal/whole-body/bendsOf";
import { limbsBent } from "../../../internal/whole-body/limbsBent";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { sized } from "../../../internal/whole-body/sized";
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

    /** Legs by which the chest is ahead of where it stood at `lowers`, which keeps the weight over the feet. */
    readonly lowerLean: IAutoMovieStagingNumber;

    /** Share of the way from standing to the seat that the seat of the body has come by `lowers`, between 0 and 1. */
    readonly lowerShare: IAutoMovieStagingNumber;

    /** Legs by which the chest is ahead of the hips while seated, negative when leaning back. */
    readonly leans: IAutoMovieStagingNumber;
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
    readonly gatherLean: IAutoMovieStagingNumber;

    /** Legs by which the chest is ahead of the feet at `rises`. */
    readonly riseLean: IAutoMovieStagingNumber;
  }

  /**
   * Bend over the feet, and come down on the seat. The body stays on it to the end of the staging.
   * If the descent is called off, the feet still bear the body until the planned arrival.
   *
   * @returns The act with the moments `begin`, `lowers`, `sits` and `end`.
   */
  export function sit(
    { body, on: support, seconds, lowerLean, lowerShare, leans, ...start }: ISit,
  ): IAutoMovieStagingGroup {
    const on = sharedFrame("@Passage/seat", support);
    const stood = standingAt(start.from);
    const cut = start.until === undefined ? undefined : sharedMoment("@Passage/seatCut", start.until);
    const { chestAt, spreads } = standsOn({ body, stood });
    const { legSpan } = limbsOf(body);
    const seat = onPart(body, "seat");
    const supports = feet(body, stood);
    const descent = AutoMovieMotionPassage.course({
      ...start,
      ...(cut === undefined ? {} : { until: cut }),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "lowers" }],
      beats: [
        beat("lowers", seconds.lowers, {
          root: { frame: onPart(body), in: on, facing: 0, spread: spreads.hips },
          named: [
            onWay(seat, on, stood, sharedNumber("@Passage/lowerShare", lowerShare), spreads.going),
            chestAt({ z: sized.of(legSpan, lowerLean) }),
          ],
          sets: "begin",
        }),
        beat("sits", seconds.sits, {
          root: over(body, on, spreads.hips),
          named: [
            {
              frame: onPart(body, "chest"),
              in: on,
              place: { x: 0, z: sized.of(legSpan, leans) },
              spread: spreads.chest,
            },
          ],
        }),
      ],
      contacts: [
        {
          a: on,
          b: seat,
          hold: SEATED,
          from: "sits",
          to: null,
          sets: "lowers",
        },
        ...supports,
      ],
    });
    if (cut === undefined) return descent;
    // The cut ends every contact in the way. Keep only the standing places
    // between the interruption and the planned handover to the seat.
    const [first, ...rest] = supports.map(({ a, b, hold }) => ({
      a,
      b,
      hold,
    }));
    const footing = AutoMovieMotionContact.bear({
      id: "footing",
      location: start.location,
      from: cut,
      until: PASSAGE.at("sits"),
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
    { body, on: support, seconds, gatherLean, riseLean, ...start }: IRise,
  ): IAutoMovieStagingGroup {
    const on = sharedFrame("@Passage/seat", support);
    const from = standingAt(start.from);
    const { legSpan } = limbsOf(body);
    const spreads = spreadsOf(body);
    const feetUnder: IAutoMovieFrameReference = underFeet(body, from);
    const trunk = (z: IAutoMovieStagingNumber): IAutoMovieMotionPlacing => ({
      frame: onPart(body, "chest"),
      in: feetUnder,
      place: { x: 0, z: sized.of(legSpan, z) },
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
              place: { x: 0, z: sized.of(legSpan, gatherLean) },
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
  spread: IAutoMovieMotionPlacing.ISpread,
): IAutoMovieMotionPlacing {
  return {
    frame: onPart(body),
    in: on,
    place: { x: 0, z: 0 },
    facing: 0,
    spread,
  };
}

/** The seat skin after a share of its way down to the seat. */
function onWay(
  seat: IAutoMovieFrameReference,
  on: IAutoMovieFrameReference,
  stood: IAutoMovieInstantReference,
  share: IAutoMovieStagingNumber,
  spread: IAutoMovieMotionPlacing.ISpread,
): IAutoMovieMotionPlacing {
  return {
    frame: seat,
    in: {
      type: "between",
      members: [
        { frame: held(seat, stood), weight: sum(1, { value: share, factor: -1 }) },
        { frame: on, weight: share },
      ],
    },
    place: { x: 0, y: 0, z: 0 },
    spread,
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
