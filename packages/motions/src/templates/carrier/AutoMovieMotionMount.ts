import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../internal/statement/ZERO";
import { bodyOf } from "../../internal/statement/bodyOf";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { SPREADS } from "../../internal/whole-body/SPREADS";
import { beat } from "../../internal/whole-body/beat";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { standsOn } from "../../internal/whole-body/standsOn";
import { tilted } from "../../internal/whole-body/tilted";
import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person gets astride of something from beside it, and off it again.
 *
 * A horse, a bicycle, a motorcycle and a bench are other seats, holds and places of the feet. What
 * then carries the rider is `AutoMovieMotionPassage.ride`. To sit down on a seat behind the body is
 * `AutoMovieMotionSeat`. The body declares the sites of a person: `seat`, soles, heels and toe pads.
 */
export namespace AutoMovieMotionMount {
  /** What both ways take. */
  export interface IAstride extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Where the seat of the body rests, with `+Y` up and `+Z` the way a rider looks. */
    readonly on: IAutoMovieFrameReference;

    /** The side of the seat on which the body stands. The leg of that side bears it while the other one goes over. */
    readonly side: AutoMovieHumanSide;

    /** What the hands hold, such as two grips, or a mane and a cantle. Both sites face each other. */
    readonly holds: readonly IAutoMovieMotionJoin[];

    /**
     * What bears the foot of that side above the ground, such as a stirrup or a pedal, as the place
     * and the part of the foot. `null`, that foot stays on the ground.
     */
    readonly step: IAutoMovieMotionJoin | null;

    /** Where the other foot rests while the body sits, as the place and the part of the foot. */
    readonly rests: IAutoMovieMotionJoin;

    /** Legs by which the other sole passes above the seat. 0.13 when absent. */
    readonly clears?: number;

    /** Seconds of the whole way. 2.8 when absent, and 4 with a step. */
    readonly seconds?: number;
  }

  /**
   * Take hold, step up where there is a step, bring the other leg over behind the seat and sit down.
   *
   * The body begins on both feet beside the seat, and stays on it to the end of the staging.
   *
   * @returns The act with the moments `begin`, `holds`, `steps` and `rises` with a step, `behind`,
   *   `over`, `planted`, `seated` and `end`.
   */
  export function mount(props: IAstride): IAutoMovieStagingGroup {
    const { body, on, side, holds, step, rests, clears, seconds = step === null ? 2.8 : 4, ...start } = props;
    const { footing } = standsOn({ body, stood: start.from });
    const { raised, passes } = placesOf(props);
    const stands = (which: AutoMovieHumanSide, to: string | null): readonly IContact[] => PARTS.map((part) => footing(`${which}${part}`, {}, { from: "begin", to, sets: null }));
    const share: number = step === null ? 0.61 * seconds : 0.4 * seconds;
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: step === null ? null : "holds" }],
      beats: [
        beat("holds", (step === null ? 0.39 : 0.2) * seconds),
        ...(step === null ? [] : [beat("steps", 0.2 * seconds), beat("rises", 0.2 * seconds, { root: raised, sets: "steps" })]),
        beat("behind", 0.26 * share, { named: [passes("behind", clears)], sets: step === null ? "holds" : "rises" }), beat("over", 0.2 * share, { named: [passes("beyond", clears)] }),
        beat("planted", 0.26 * share), beat("seated", 0.28 * share),
      ],
      contacts: [
        ...holds.map((hold): IContact => ({ ...hold, from: "holds", to: null, sets: "begin" })),
        ...stands(side, step === null ? null : "holds"), ...stands(otherOf(side), step === null ? "holds" : "steps"),
        ...(step === null ? [] : [{ ...step, from: "steps", to: null, sets: "holds" }]),
        { ...rests, from: "planted", to: null, sets: null }, { a: on, b: onPart(body, "seat"), hold: SEATED, from: "seated", to: null, sets: "planted" },
      ],
    });
  }

  /** How a rider gets off. */
  export interface IDismount extends IAstride {
    /** Bodies on which the feet come down, such as the ground. */
    readonly onto: readonly [string, ...string[]];
  }

  /**
   * Leave the seat, bring the far leg back over behind it, stand on that foot and let go.
   *
   * The body sits astride at the begin, holds on and has its feet where `step` and `rests` say. Without a
   * step the foot of the side is on the ground already.
   *
   * @returns The act with the moments `begin`, `rises`, `over`, `behind`, `down`, `lands` with a step,
   *   `stands` and `end`.
   */
  export function dismount(props: IDismount): IAutoMovieStagingGroup {
    const { body, on, side, holds, step, rests, clears, onto, seconds = step === null ? 2.8 : 4, ...start } = props;
    const { footing } = standsOn({ body, stood: start.from });
    const { leg } = limbsOf(body);
    const { raised, passes } = placesOf(props);
    const other: AutoMovieHumanSide = otherOf(side);
    /** The ground beside the seat, so many legs out and ahead of its middle. */
    const beside = (out: number, ahead: number): IAutoMovieFrameReference => ({ type: "projected", from: shifted(on, { x: leg(signOf(side) * out), z: leg(ahead) }), onto });
    const lands = (which: AutoMovieHumanSide, ahead: number, from: string, sets: string | null): IContact => ({ a: beside(0.42, ahead), b: onPart(body, `${which}Sole`), hold: LEVEL, from, to: null, sets });
    const last: string = step === null ? "down" : "lands";
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: last, to: null }],
      beats: [
        beat("rises", 0.25 * seconds, step === null ? {} : { root: raised, sets: "begin" }), beat("over", 0.15 * seconds, { named: [passes("beyond", clears)], sets: "rises" }), beat("behind", 0.12 * seconds, { named: [passes("behind", clears)] }),
        beat("down", 0.18 * seconds), ...(step === null ? [] : [beat("lands", 0.15 * seconds)]),
        beat("stands", (step === null ? 0.3 : 0.15) * seconds, { root: { frame: onPart(body), in: beside(0.42, step === null ? -0.15 : 0), place: { x: 0, y: leg(0.98), z: 0 }, spread: SPREADS.over }, sets: last }),
      ],
      contacts: [
        ...holds.map((hold): IContact => ({ ...hold, from: "begin", to: last, sets: null })),
        { a: on, b: onPart(body, "seat"), hold: SEATED, from: "begin", to: "rises", sets: null }, { ...rests, from: "begin", to: "rises", sets: null },
        lands(other, step === null ? -0.3 : -0.12, "down", null),
        ...(step === null ? PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })) : [{ ...step, from: "begin", to: "down", sets: null }, lands(side, 0.12, "lands", "down")]),
      ],
    });
  }
}

/** The hips over a foot that bears high, and the far sole on its way behind the seat, on the near side and beyond. */
function placesOf({ body, on, side }: Pick<AutoMovieMotionMount.IAstride, "body" | "on" | "side">) {
  const { leg } = limbsOf(body);
  const sign: 1 | -1 = signOf(side);
  return {
    raised: { frame: onPart(body), in: on, place: { x: leg(0.22 * sign), y: leg(0.25), z: 0 }, spread: SPREADS.over } satisfies IAutoMovieMotionPlacing,
    passes: (where: "behind" | "beyond", clears: number = 0.13): IAutoMovieMotionPlacing => ({
      frame: onPart(body, `${otherOf(side)}Sole`), in: on, place: { x: leg((where === "behind" ? 0.11 : -0.28) * sign), y: leg(clears), z: leg(where === "behind" ? -0.47 : -0.36) }, spread: SPREADS.swinging,
    }),
  };
}

function signOf(side: AutoMovieHumanSide): 1 | -1 {
  return side === "left" ? 1 : -1;
}

function otherOf(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

const PARTS = ["Heel", "ToePads"] as const;
/** The pelvis tips over the seat bones as the trunk leans. */
const SEATED: IAutoMovieDirections = { ...tilted(50), x: bounded(0.05), y: ZERO, z: bounded(0.05), turnY: bounded(20) };
/** A foot that comes down flat, turned as the hip lets it. */
const LEVEL: IAutoMovieDirections = { ...tilted(15), x: bounded(0.05), y: ZERO, z: bounded(0.05), turnY: bounded(30) };
