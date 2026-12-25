import type { AutoMovieBodySide, IAutoMovieBodySet, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../internal/statement/ZERO";
import { act } from "../../internal/statement/act";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { bodyOf } from "../../internal/statement/bodyOf";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { FOOT_PARTS } from "../../internal/whole-body/FOOT_PARTS";
import { spreadsOf } from "../../internal/whole-body/spreadsOf";
import { beat } from "../../internal/whole-body/beat";
import { bendsOf } from "../../internal/whole-body/bendsOf";
import { limbsBent } from "../../internal/whole-body/limbsBent";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { otherOf } from "../../internal/whole-body/otherOf";
import { outOf } from "../../internal/whole-body/outOf";
import { standsOn } from "../../internal/whole-body/standsOn";
import { tilted } from "../../internal/whole-body/tilted";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";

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
    readonly side: AutoMovieBodySide;

    /** What the hands hold, such as two grips, or a mane and a cantle. Both sites face each other. */
    readonly holds: readonly IAutoMovieMotionJoin[];

    /**
     * What bears the foot of that side above the ground, such as a stirrup or a pedal, as the place
     * and the part of the foot. `null`, that foot stays on the ground.
     */
    readonly step: IAutoMovieMotionJoin | null;

    /** Where the other foot rests while the body sits, as the place and the part of the foot. */
    readonly rests: IAutoMovieMotionJoin;

    /**
     * Metres by which the free leg stays clear of what is mounted while passing over it. 0.1 when
     * absent.
     *
     * @minimum 0
     */
    readonly clears?: number;

    /** Id of what is mounted, for the clearance of the free leg. Read from `on` when absent. */
    readonly mount?: string;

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
    const { location } = props;
    return act(props, ({ body, on, side, holds, step, rests, clears = CLEARS, mount: mounted, seconds = step === null ? 2.8 : 4 }) => {
      const { footing } = standsOn({ body, stood: at("begin") });
      const other: AutoMovieBodySide = otherOf(side);
      const stands = (which: AutoMovieBodySide, to: string | null): readonly IContact[] => FOOT_PARTS.map((part) => footing(`${which}${part}`, {}, { from: "begin", to, sets: null }));
      const share: number = step === null ? 0.61 * seconds : 0.4 * seconds;
      const names: readonly string[] = ["holds", ...(step === null ? [] : ["steps", "rises"]), "behind", "over", "planted", "seated"];
      return {
        moments: [...names.map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: step === null ? null : "holds" }],
            beats: [
              beat("holds", (step === null ? 0.39 : 0.2) * seconds),
              ...(step === null ? [] : [beat("steps", 0.2 * seconds), beat("rises", 0.2 * seconds, { ...raisedOf(body, on, step, side), sets: "steps" })]),
              beat("behind", 0.26 * share), beat("over", 0.2 * share),
              beat("planted", 0.26 * share), beat("seated", 0.28 * share),
            ],
            contacts: [
              ...holds.map((hold): IContact => ({ ...hold, from: "holds", to: null, sets: "begin" })),
              ...stands(side, step === null ? null : "holds"), ...stands(other, step === null ? "holds" : "steps"),
              ...(step === null ? [] : [{ ...step, from: "steps", to: null, sets: "holds" }]),
              { ...rests, from: "planted", to: null, sets: null }, { a: on, b: onPart(body, "seat"), hold: seated(body), from: "seated", to: null, sets: "planted" },
            ],
          }),
          AutoMovieMotionReach.apart({
            id: "clears", location, from: at(step === null ? "goes/holds" : "goes/rises"), a: legSet(body, other), b: mountedSet(on, mounted), margin: clears, yields: "a", lasts: at("goes/planted"),
          }),
        ],
      };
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
    const { location } = props;
    return act(props, ({ body, on, side, holds, step, rests, clears = CLEARS, mount: mounted, onto, seconds = step === null ? 2.8 : 4 }) => {
      const { footing } = standsOn({ body, stood: at("begin") });
      const { leg } = limbsOf(body);
      const other: AutoMovieBodySide = otherOf(side);
      /** The ground beside the seat, so many legs out and ahead of its middle. */
      const beside = (out: number, ahead: number): IAutoMovieFrameReference => ({ type: "projected", from: shifted(on, { x: leg(outOf(side) * out), z: leg(ahead) }), onto });
      const lands = (which: AutoMovieBodySide, ahead: number, from: string, sets: string | null): IContact => ({ a: beside(0.42, ahead), b: onPart(body, `${which}Sole`), hold: level(body), from, to: null, sets });
      const last: string = step === null ? "down" : "lands";
      const names: readonly string[] = ["rises", "over", "behind", "down", ...(step === null ? [] : ["lands"]), "stands"];
      return {
        moments: [...names.map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), balanced: [{ bodies: [bodyOf.id(body)], from: last, to: null }],
            beats: [
              beat("rises", 0.25 * seconds, step === null ? {} : { ...raisedOf(body, on, step, side), sets: "begin" }), beat("over", 0.15 * seconds), beat("behind", 0.12 * seconds),
              beat("down", 0.18 * seconds), ...(step === null ? [] : [beat("lands", 0.15 * seconds)]),
              beat("stands", (step === null ? 0.3 : 0.15) * seconds, {
                root: { frame: onPart(body), in: beside(0.42, step === null ? -0.15 : 0), place: { x: 0, z: 0 }, spread: spreadsOf(body).over },
                bends: bendsOf(body, limbsBent({ knee: 0 })), sets: last,
              }),
            ],
            contacts: [
              ...holds.map((hold): IContact => ({ ...hold, from: "begin", to: last, sets: null })),
              { a: on, b: onPart(body, "seat"), hold: seated(body), from: "begin", to: "rises", sets: null }, { ...rests, from: "begin", to: "rises", sets: null },
              lands(other, step === null ? -0.3 : -0.12, "down", null),
              ...(step === null ? FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })) : [{ ...step, from: "begin", to: "down", sets: null }, lands(side, 0.12, "lands", "down")]),
            ],
          }),
          AutoMovieMotionReach.apart({
            id: "clears", location, from: at("goes/rises"), a: legSet(body, other), b: mountedSet(on, mounted), margin: clears, yields: "a", lasts: at("goes/down"),
          }),
        ],
      };
    });
  }
}

/** The hips stand over the step, as high as the straight leg lifts them. */
function raisedOf(body: IAutoMovieMotionBody, on: IAutoMovieFrameReference, step: IAutoMovieMotionJoin, side: AutoMovieBodySide): Pick<AutoMovieMotionPassage.ICourse.IBeat, "root" | "bends"> {
  return {
    root: { frame: onPart(body), in: { type: "aligned", place: step.a, attitude: on }, place: { x: 0, z: 0 }, spread: spreadsOf(body).over },
    bends: bendsOf(body, limbsBent({ knee: 0 }, [side])),
  };
}

/** The links of the leg that passes over the mount. */
function legSet(body: IAutoMovieMotionBody, side: AutoMovieBodySide): IAutoMovieBodySet {
  const id: string = bodyOf.id(body);
  return { bodies: [id], only: ["UpperLeg", "LowerLeg", "Foot"].map((part) => ({ body: id, part: bodyOf.part(body, `${side}${part}`) })) };
}

/** What is mounted, by explicit id or read from its seat frame. */
function mountedSet(on: IAutoMovieFrameReference, mount?: string): IAutoMovieBodySet {
  const id: string | undefined = mount ?? frameBody(on);
  return { bodies: id === undefined ? [] : [id] };
}

function frameBody(frame: IAutoMovieFrameReference): string | undefined {
  switch (frame.type) {
    case "body": return frame.body;
    case "offset":
    case "projected":
    case "aimed": return frameBody(frame.from);
    case "held":
    case "delayed":
    case "base":
    case "carried": return frameBody(frame.frame);
    case "aligned": return frameBody(frame.place);
    case "mass": return frame.bodies[0];
    case "between": return frameBody(frame.members[0]!.frame);
    case "world": return undefined;
  }
}

/** Metres by which the free leg stays clear of the mount when none is stated. */
const CLEARS: number = 0.1;

/** The pelvis tips over the seat bones as the trunk leans. */
function seated(body: IAutoMovieMotionBody): IAutoMovieDirections {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(50), x: play, y: ZERO, z: play, turnY: bounded(20) };
}

/** A foot that comes down flat, turned as the hip lets it. */
function level(body: IAutoMovieMotionBody): IAutoMovieDirections {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(15), x: play, y: ZERO, z: play, turnY: bounded(30) };
}
