import type {
  AutoMovieBodySide,
  IAutoMovieBodySet,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { after } from "../../internal/statement/after";
import { bodyOf } from "../../internal/statement/bodyOf";
import { labelled } from "../../internal/statement/labelled";
import { sharedDirections } from "../../internal/statement/sharedDirections";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { sum } from "../../internal/statement/sum";
import { FOOT_PARTS } from "../../internal/whole-body/FOOT_PARTS";
import { beat } from "../../internal/whole-body/beat";
import { bendsOf } from "../../internal/whole-body/bendsOf";
import { limbsBent } from "../../internal/whole-body/limbsBent";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { otherOf } from "../../internal/whole-body/otherOf";
import { outOf } from "../../internal/whole-body/outOf";
import { sized } from "../../internal/whole-body/sized";
import { standsOn } from "../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

const { on: onPart, beside: shifted } = AutoMovieMotionFrame;
const { act, at } = labelled("Mount");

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

    /** Where the sole of the free foot is at `behind` and at `over`. Both have to be over what is mounted there, since the shorter way goes through it. */
    readonly passes: Readonly<Record<"behind" | "over", IPassed>>;

    /**
     * Metres by which the free leg stays clear of what is mounted while passing over it.
     *
     * @minimum 0
     */
    readonly clears: IAutoMovieStagingNumber;

    /** Id of what is mounted, for the clearance of the free leg. */
    readonly mount: string;

    /** What the seat contact holds on the saddle or seat. */
    readonly seatHold: IAutoMovieDirections;
  }

  /** A place beside the seat in legs of the body: out to the side on which it stands, up, and ahead. */
  export interface IPassed {
    readonly out: IAutoMovieStagingNumber;
    readonly up: IAutoMovieStagingNumber;
    readonly ahead: IAutoMovieStagingNumber;
  }

  /** Beat durations of a mount, counted from the beat before. */
  export interface IMountTimes {
    readonly holds: AutoMovieMotionWhen;
    readonly steps?: AutoMovieMotionWhen;
    readonly rises?: AutoMovieMotionWhen;
    readonly behind: AutoMovieMotionWhen;
    readonly over: AutoMovieMotionWhen;
    readonly planted: AutoMovieMotionWhen;
    readonly seated: AutoMovieMotionWhen;
  }

  /** How a rider gets astride. */
  export type IMount = IAstride & (
    | { readonly step: IAutoMovieMotionJoin; readonly times: Required<IMountTimes> }
    | { readonly step: null; readonly times: IMountTimes & { readonly steps?: never; readonly rises?: never } }
  );

  /**
   * Take hold, step up where there is a step, bring the other leg over behind the seat and sit down.
   *
   * The body begins on both feet beside the seat, and stays on it to the end of the staging.
   *
   * @returns The act with the moments `begin`, `holds`, `steps` and `rises` with a step, `behind`,
   *   `over`, `planted`, `seated` and `end`.
   */
  export function mount(props: IMount): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      (
        { body, on: seat, side, holds, rests, passes, clears, mount: mounted, seatHold, times },
      ) => {
        const on = sharedFrame("@Mount/seat", seat);
        const ascent = props.step === null ? null : {
          step: { ...props.step, a: sharedFrame("@Mount/step", props.step.a) },
          times: props.times,
        };
        const step = ascent?.step ?? null;
        const { footing, spreads } = standsOn({ body, stood: at("begin") });
        const other: AutoMovieBodySide = otherOf(side);
        const stands = (
          which: AutoMovieBodySide,
          to: string | null,
        ): readonly IContact[] =>
          FOOT_PARTS.map((part) =>
            footing(`${which}${part}`, {}, { from: "begin", to, sets: null }),
          );
        const names: readonly string[] = [
          "holds",
          ...(step === null ? [] : ["steps", "rises"]),
          "behind",
          "over",
          "planted",
          "seated",
        ];
        return {
          moments: [
            ...names.map((name) => after(name, at(`way/goes/${name}`), 0)),
            after("end", at("way/goes/end"), 0),
          ],
          way: [
            AutoMovieMotionPassage.course({
              id: "goes",
              location,
              from: at("begin"),
              balanced: [
                {
                  bodies: [bodyOf.id(body)],
                  from: "begin",
                  to: step === null ? null : "holds",
                },
              ],
              beats: [
                beat("holds", times.holds),
                ...(ascent === null ? [] : [beat("steps", ascent.times.steps), beat("rises", ascent.times.rises, { ...raisedOf(body, on, ascent.step, side, spreads.over), sets: "steps" })]),
                beat(
                  "behind",
                  times.behind,
                  freeFootAt(body, on, side, passes.behind, spreads.swinging),
                ),
                beat(
                  "over",
                  times.over,
                  freeFootAt(body, on, side, passes.over, spreads.swinging),
                ),
                beat("planted", times.planted),
                beat("seated", times.seated),
              ],
              contacts: [
                ...holds.map((hold): IContact => ({ ...hold, from: "holds", to: null, sets: "begin" })),
                ...stands(side, step === null ? null : "holds"),
                ...stands(other, step === null ? "holds" : "steps"),
                ...(step === null ? [] : [{ ...step, from: "steps", to: null, sets: "holds" }]),
                { ...rests, from: "planted", to: null, sets: null },
                {
                  a: on,
                  b: onPart(body, "seat"),
                  hold: seatHold,
                  from: "seated",
                  to: null,
                  sets: "planted",
                },
              ],
            }),
            AutoMovieMotionReach.apart({
              id: "clears",
              location,
              from: at(step === null ? "goes/holds" : "goes/rises"),
              a: legSet(body, other),
              b: { bodies: [mounted] },
              margin: clears,
              yields: "a",
              lasts: at("goes/planted"),
            }),
          ],
        };
      },
    );
  }

  /** Beat durations of a dismount, counted from the beat before. */
  export interface IDismountTimes {
    readonly rises: AutoMovieMotionWhen;
    readonly over: AutoMovieMotionWhen;
    readonly behind: AutoMovieMotionWhen;
    readonly down: AutoMovieMotionWhen;
    readonly lands?: AutoMovieMotionWhen;
    readonly stands: AutoMovieMotionWhen;
  }

  /** Landing places beside the seat, in legs. */
  export interface ILanding {
    /** Legs out from the seat middle to the landing line. */
    readonly out: IAutoMovieStagingNumber;

    /** Legs ahead of the seat middle where the far foot lands. */
    readonly otherAhead: IAutoMovieStagingNumber;

    /** Legs ahead of the seat middle where the near foot lands (when stepping down from a step). */
    readonly sideAhead?: IAutoMovieStagingNumber;

    /** Legs ahead of the seat middle where the hips finish standing. */
    readonly hipsAhead: IAutoMovieStagingNumber;
  }

  /** How a rider gets off. */
  export type IDismount = IAstride & {
    /** Bodies on which the feet come down, such as the ground. */
    readonly onto: readonly [string, ...string[]];

    /** What each landing foot holds on the ground. */
    readonly footHold: IAutoMovieDirections;
  } & (
    | {
        readonly step: IAutoMovieMotionJoin;
        readonly times: Required<IDismountTimes>;
        readonly landing: Required<ILanding>;
      }
    | {
        readonly step: null;
        readonly times: IDismountTimes & { readonly lands?: never };
        readonly landing: ILanding & { readonly sideAhead?: never };
      }
  );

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
    return act(props, (
      { body, on: seat, side, holds, rests, passes, clears, mount: mounted, seatHold, footHold, onto, times, landing },
    ) => {
      const on = sharedFrame("@Mount/seat", seat);
      const descent = props.step === null ? null : {
        step: { ...props.step, a: sharedFrame("@Mount/step", props.step.a) },
        ahead: props.landing.sideAhead,
        lands: props.times.lands,
      };
      const step = descent?.step ?? null;
      const { footing, spreads } = standsOn({ body, stood: at("begin") });
      const { legSpan } = limbsOf(body);
      const other: AutoMovieBodySide = otherOf(side);
      const out = sharedNumber("@Mount/out", landing.out);
      const hold = step === null ? footHold : sharedDirections("@Mount/footHold", footHold);
      /** The ground beside the seat, so many legs out and ahead of its middle. */
      const beside = (ahead: IAutoMovieStagingNumber): IAutoMovieFrameReference => ({
        type: "projected",
        from: shifted(on, sized.place(legSpan, { x: sum({ value: out, factor: outOf(side) }), z: ahead })),
        onto,
      });
      const lands = (
        which: AutoMovieBodySide,
        ahead: IAutoMovieStagingNumber,
        from: string,
        sets: string | null,
      ): IContact => ({ a: beside(ahead), b: onPart(body, `${which}Sole`), hold, from, to: null, sets });
      const last: string = step === null ? "down" : "lands";
      const names: readonly string[] = ["rises", "over", "behind", "down", ...(step === null ? [] : ["lands"]), "stands"];
      return {
        moments: [...names.map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), balanced: [{ bodies: [bodyOf.id(body)], from: last, to: null }],
            beats: [
              beat("rises", times.rises, step === null ? {} : { ...raisedOf(body, on, step, side, spreads.over), sets: "begin" }), beat("over", times.over, freeFootAt(body, on, side, passes.over, spreads.swinging)), beat("behind", times.behind, freeFootAt(body, on, side, passes.behind, spreads.swinging)),
              beat("down", times.down), ...(descent === null ? [] : [beat("lands", descent.lands)]),
              beat("stands", times.stands, {
                root: { frame: onPart(body), in: beside(landing.hipsAhead), place: { x: 0, z: 0 }, spread: spreads.over },
                bends: bendsOf(body, limbsBent({ knee: 0 })), sets: last,
              }),
            ],
            contacts: [
              ...holds.map((hold): IContact => ({ ...hold, from: "begin", to: last, sets: null })),
              { a: on, b: onPart(body, "seat"), hold: seatHold, from: "begin", to: "rises", sets: null }, { ...rests, from: "begin", to: "rises", sets: null },
              lands(other, landing.otherAhead, "down", null),
              ...(descent === null ? FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })) : [{ ...descent.step, from: "begin", to: "down", sets: null }, lands(side, descent.ahead, "lands", "down")]),
            ],
          }),
          AutoMovieMotionReach.apart({
            id: "clears", location, from: at("goes/rises"), a: legSet(body, other), b: { bodies: [mounted] }, margin: clears, yields: "a", lasts: at("goes/down"),
          }),
        ],
      };
    });
  }
}

/** The hips stand over the step, as high as the straight leg lifts them. */
function raisedOf(
  body: IAutoMovieMotionBody,
  on: IAutoMovieFrameReference,
  step: IAutoMovieMotionJoin,
  side: AutoMovieBodySide,
  spread: IAutoMovieMotionPlacing.ISpread,
): Pick<AutoMovieMotionPassage.ICourse.IBeat, "root" | "bends"> {
  return {
    root: {
      frame: onPart(body),
      in: { type: "aligned", place: step.a, attitude: on },
      place: { x: 0, z: 0 },
      spread,
    },
    bends: bendsOf(body, limbsBent({ knee: 0 }, [side])),
  };
}

/** The sole of the foot that goes over, at a place beside the seat. */
function freeFootAt(
  body: IAutoMovieMotionBody,
  on: IAutoMovieFrameReference,
  side: AutoMovieBodySide,
  { out, up, ahead }: AutoMovieMotionMount.IPassed,
  spread: IAutoMovieMotionPlacing.ISpread,
): Pick<AutoMovieMotionPassage.ICourse.IBeat, "named"> {
  const place = sized.place(limbsOf(body).legSpan, {
    x: sum({ value: out, factor: outOf(side) }),
    y: up,
    z: ahead,
  });
  return {
    named: [
      {
        frame: onPart(body, `${otherOf(side)}Sole`),
        in: on,
        place,
        spread,
      },
    ],
  };
}

/** The links of the leg that passes over the mount. */
function legSet(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
): IAutoMovieBodySet {
  const id: string = bodyOf.id(body);
  return {
    bodies: [id],
    only: ["UpperLeg", "LowerLeg", "Foot"].map((part) => ({
      body: id,
      part: bodyOf.part(body, `${side}${part}`),
    })),
  };
}
