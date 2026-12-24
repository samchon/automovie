import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { beat } from "../../../internal/whole-body/beat";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { tilted } from "../../../internal/whole-body/tilted";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * A person sits down on a seat behind them and rises from it, with both feet where they stand.
 *
 * The seat says how low the body comes and where it rests, so a stool, a bench and a sofa are the
 * same act. The body declares the sites of a person: `seat`, soles, heels and toe pads, and the
 * link `chest`.
 */
export namespace AutoMovieMotionSeat {
  /** What both ways take. */
  export interface ISeat extends IAutoMovieMotionStart {
    readonly body: string;

    /** Where the seat of the body rests, with `+Y` up and `+Z` the way a sitter looks. */
    readonly on: IAutoMovieFrameReference;

    /** Seconds of the whole way. 1.4 when absent. */
    readonly seconds?: number;

    /** Legs by which the chest is ahead of the hips of a sitter, negative when they lean back. 0 when absent. */
    readonly leans?: number;
  }

  /**
   * Bend over the feet, and come down on the seat. The body stays on it to the end of the staging.
   *
   * @returns The act with the moments `begin`, `lowers`, `sits` and `end`.
   */
  export function sit({ body, on, seconds = 1.4, leans = 0, ...start }: ISeat): IAutoMovieStagingGroup {
    const { chestAt } = standsOn({ body, stood: start.from });
    const { leg, legs } = limbsOf(body);
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [body], from: "begin", to: "lowers" }],
      beats: [
        beat("lowers", 0.55 * seconds, { root: halfWay(body, on, start.from), named: [chestAt(legs({ z: 0.13 }))], sets: "begin" }),
        beat("sits", 0.45 * seconds, { root: over(body, on), named: [{ frame: onPart(body, "chest"), in: on, place: { x: 0, z: leg(leans) }, spread: { distance: 0.04, angle: 15 } }] }),
      ],
      contacts: [{ a: on, b: onPart(body, "seat"), hold: SEATED, from: "sits", to: null, sets: "lowers" }, ...feet(body, start.from)],
    });
  }

  /**
   * Bring the trunk over the feet, leave the seat and stand.
   *
   * @returns The act with the moments `begin`, `gathers`, `rises`, `stands` and `end`.
   */
  export function rise({ body, on, seconds = 1.4, leans = 0, ...start }: ISeat): IAutoMovieStagingGroup {
    const { from } = start;
    const { leg } = limbsOf(body);
    const feetUnder: IAutoMovieFrameReference = between(body, from);
    const trunk = (z: number): IAutoMovieMotionPlacing => ({ frame: onPart(body, "chest"), in: feetUnder, place: { x: 0, z: leg(z) }, spread: { distance: 0.04, angle: 15 } });
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [body], from: "gathers", to: null }],
      beats: [
        beat("gathers", 0.35 * seconds, { named: [{ frame: onPart(body, "chest"), in: on, place: { x: 0, z: leg(leans + 0.35) }, spread: { distance: 0.06, angle: 20 } }], sets: "begin" }),
        beat("rises", 0.3 * seconds, { named: [trunk(0.1)] }),
        beat("stands", 0.35 * seconds, { root: { frame: onPart(body), in: feetUnder, place: { x: 0, y: leg(0.98), z: leg(-0.04) }, facing: 0, spread: { distance: 0.04, angle: 8 } }, named: [trunk(-0.04)] }),
      ],
      contacts: [{ a: on, b: onPart(body, "seat"), hold: SEATED, from: "begin", to: "gathers", sets: null }, ...feet(body, from)],
    });
  }
}

/** The hips over the seat, as far down as it lets them come. */
function over(body: string, on: IAutoMovieFrameReference): IAutoMovieMotionPlacing {
  return { frame: onPart(body), in: on, place: { x: 0, z: 0 }, facing: 0, spread: { distance: 0.04, angle: 8 } };
}

/** The hips on their way down, two thirds of the way back to the seat. */
function halfWay(body: string, on: IAutoMovieFrameReference, stood: IAutoMovieInstantReference): IAutoMovieMotionPlacing {
  const { leg } = limbsOf(body);
  return {
    // The place over the seat has the height of the hips there: about a tenth of a leg over the skin that rests.
    frame: onPart(body), in: { type: "between", members: [{ frame: held(onPart(body), stood), weight: 0.35 }, { frame: shifted(on, { y: leg(0.1) }), weight: 0.65 }] },
    place: { x: 0, y: leg(0.1), z: 0 }, spread: { distance: 0.05, angle: 15 },
  };
}

/** Between both soles, with `+Y` up and `+Z` the way the toes look. */
function between(body: string, stood: IAutoMovieInstantReference): IAutoMovieFrameReference {
  return { type: "between", members: (["left", "right"] as const).map((side) => ({ frame: facing(held(onPart(body, `${side}Sole`), stood)), weight: 0.5 })) as [{ frame: IAutoMovieFrameReference; weight: number }, { frame: IAutoMovieFrameReference; weight: number }] };
}

/** Both feet stay where they are to the end. */
function feet(body: string, stood: IAutoMovieInstantReference): readonly AutoMovieMotionPassage.ICourse.IContact[] {
  const { footing } = standsOn({ body, stood });
  return ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null }));
}

const ZERO = { type: "held", value: 0 } as const;

/** The pelvis tips over the seat bones as the trunk leans. */
const SEATED: IAutoMovieDirections = { ...tilted(50), x: ZERO, y: ZERO, z: ZERO, turnY: { type: "bounded", least: -20, most: 20 } };
