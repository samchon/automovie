import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { standingAt } from "../../../internal/locomotion/standingAt";
import { PASSAGE } from "../../../internal/statement/PASSAGE";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { labelled } from "../../../internal/statement/labelled";
import { located } from "../../../internal/statement/located";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { levelAt } from "../../../internal/whole-body/levelAt";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { sized } from "../../../internal/whole-body/sized";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

const { act, at } = labelled("Dance");

/**
 * The feet and the hips of a dancer, with one footfall or one sway at each stated moment.
 *
 * Arms, head and a partner are further acts. The body declares the sites `leftSole`, `leftHeel` and
 * `leftToePads` with their right partners.
 */
export namespace AutoMovieMotionDance {
  /** To the left and ahead of where it was at the begin, and degrees to the left, in the axes that the dancer then had. */
  export interface IPlace<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x?: Quantity;
    readonly z?: Quantity;
    readonly turn?: Quantity;
  }

  /** Who dances. */
  export interface IDancer {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which the dancer stands where all places are counted from. That of the begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** One footfall, in plain numbers or in those that a dance may draw or read from a table. */
  export type IStep<Quantity extends IAutoMovieStagingNumber = number> = {
    /** Its name, which is the moment at which the foot comes down. The foot leaves at `off <name>`. */
    readonly name: string;

    /** Seconds from the begin of the act. */
    readonly at: Quantity;
    readonly side: AutoMovieBodySide;

    /** Moment that releases the landing contact, such as `off back`. With null it stays. */
    readonly until: string | null;

    /** Where the foot comes to. Its way there and its support read the same place. */
    readonly foot: IPlace<Quantity>;

    /** Legs by which the hips are higher than in a stand, negative when lower. Open when absent. */
    readonly rises?: Quantity;

    /**
     * Seconds for which this foot is in the air before it comes down.
     *
     * @exclusiveMinimum 0
     */
    readonly air: Quantity;

    /** Part of the other foot that carries the weight while this foot is in the air. Its toe pads alone where its heel has not come down. */
    readonly bears: "Sole" | "ToePads";

    /** Whether only the ball of the foot comes down. */
    readonly ball?: boolean;
  } & (
    | {
        /** Where the hips are then. */
        readonly hips: IPlace<Quantity>;
        readonly facing?: never;
      }
    | {
        readonly hips?: never;
        /** Degrees to the left the hips face. Their place stays open over the foot that lands. */
        readonly facing: Quantity;
      }
  );

  /** A dance of steps. */
  export type ISteps = IAutoMovieMotionStart & IDancer & {
    /** What the places of the steps are counted in: legs of the dancer, or metres of the scene where a floor says where they are. */
    readonly by: "leg" | "scene";

    /**
     * The footfalls in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep<IAutoMovieStagingNumber>, ...IStep<IAutoMovieStagingNumber>[]];

    /** Moment when each foot leaves its opening support. With null it stays. */
    readonly opening: Readonly<Record<AutoMovieBodySide, string | null>>;

    /** Legs by which a foot is lifted on its way. One dance has one lift. */
    readonly lift: IAutoMovieStagingNumber;
  } & (
    | {
        /** `null`, the body stays as the last step leaves it. */
        readonly closes: null;
        readonly endFacing?: never;
      }
    | {
        /** Seconds from the last footfall to a quiet stand, the moment `stood`. */
        readonly closes: IAutoMovieStagingNumber;
        /** Degrees to the left the hips face at `stood`. */
        readonly endFacing: IAutoMovieStagingNumber;
      }
  );

  /** Step by step, with a stated end for each support. */
  export function steps(
    { body, by, stood: stoodAt, steps: falls, opening, lift, closes, endFacing, ...start }: ISteps,
  ): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = standingAt(start.from, stoodAt);
    const { massOver, spreads } = standsOn({ body, stood });
    const { leg, placed, touches, wayFrom } = floorOf(body, by, stood, spreads);
    const height = leg(sharedNumber("@Passage/lift", lift));
    const steps = falls.map(({ name, at: time, side, foot, until, ball = false, hips, facing, rises, air, bears }, index) => ({
      name, at: time, side, foot: footed(index, foot), until, ball, air, bears,
      open: hips === undefined,
      root: hips === undefined ? placed({ turn: facing }, rises, true) : placed(hips, rises),
    }));
    const supports: Record<AutoMovieBodySide, IContact[]> = { left: [], right: [] };
    for (const side of SIDES)
      for (const part of FOOT_PARTS)
        supports[side].push(touches(side, part, {}, { from: "begin", to: opening[side], sets: null }));
    // Each footfall is timed from the start. Its departure and midpoint follow that footfall even if a prior step shifts.
    const [first, ...others] = steps.flatMap(
      ({ name, at: comes, side, foot: to, until, ball, open, root, air, bears }, index) => {
        supports[side].push(touches(side, ball ? "ToePads" : "Sole", to, { from: name, to: until, sets: null }));
        if (ball && until === null && closes !== null)
          supports[side].push(touches(side, "Heel", to, { from: "stood", to: null, sets: name }));
        const off = `off ${name}`;
        const sole = AutoMovieMotionFrame.on(body, `${side}Sole`);
        const support = `${otherOf(side)}${bears}`;
        const landed = ball ? `${side}ToePads` : `${side}Sole`;
        return [
          beat(
            off,
            PASSAGE.at(name, sum({ value: air, factor: -1 })),
            {
              ...(index === 0 ? { root: placed({}, undefined, true), sets: "begin" } : {}),
              named: [massOver({ [support]: 1 })],
            },
          ),
          beat(`mid ${name}`, { type: "between", from: PASSAGE.at(off), to: PASSAGE.at(name), share: 0.5 }, {
            sets: off,
            named: [
              {
                frame: sole,
                in: {
                  type: "aligned",
                  place: {
                    type: "between",
                    members: [
                      { frame: AutoMovieMotionFrame.held(sole, PASSAGE.at(off)), weight: 0.5 },
                      { frame: wayFrom(levelAt(AutoMovieMotionFrame.held(sole, stood), { body, stood }), to), weight: 0.5 },
                    ],
                  },
                  attitude: AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood),
                },
                place: { x: 0, y: height, z: 0 },
                spread: spreads.sole,
              },
            ],
          }),
          beat(name, comes, { after: "begin", root, ...(open ? { named: [massOver({ [landed]: 1 })] } : {}) }),
        ];
      },
    );
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [first!, ...others, ...(closes === null ? [] : [beat("stood", closes, { root: placed({ turn: endFacing }, undefined, true), named: [massOver({ leftSole: 0.5, rightSole: 0.5 })] })])],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: `off ${steps[0]!.name}` }, ...(closes === null ? [] : [{ bodies: [bodyOf.id(body)] as const, from: "stood", to: null }])],
      contacts: [...supports.left, ...supports.right],
    });
  }

  /** Both feet stay and the hips go somewhere on each beat. */
  export type ISway = IAutoMovieMotionStart & IDancer & {
    /**
     * Seconds until the first beat, and from one beat to the next. The entry hold ends halfway to
     * that first beat. A moving sway uses the same tempo for the cycle and closing beats.
     */
    readonly opens: IAutoMovieStagingNumber;
    readonly seconds: IAutoMovieStagingNumber;

    /**
     * Share of each way to a later pose by which the hips may set out before they reach the last one,
     * from 0 to one half. 0 stops them at each pose.
     */
    readonly overlap: IAutoMovieStagingNumber;

    /**
     * How often the hips go away from the first beat and come back to it. With `aside`, they come
     * back over the beat on the other side, else over the rise between two beats.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly passes: number;

    /** Publish the numbered beats and rises. Defaults to true. With false, only the opening hold, stand and boundaries are named. */
    readonly numbered?: boolean;

    /** Seconds from the last rise to a quiet stand, the moment `stood`. */
    readonly closes: IAutoMovieStagingNumber;

    /** Legs by which the hips are lower on a beat. */
    readonly sinks?: IAutoMovieStagingNumber;

    /** Parts of the feet that do not touch, such as `leftToePads` of toes that tap. */
    readonly free?: readonly string[];
  } & (
    | {
        /** Legs to the left on the first beat and to the right on the next. */
        readonly aside: IAutoMovieStagingNumber;
        /** End one beat later on the other side. */
        readonly ends?: "far";
        /** Share of the sideways distance still to travel to the middle on a rise. */
        readonly trails: IAutoMovieStagingNumber;
      }
    | { readonly aside?: never; readonly ends?: never; readonly trails?: never }
  );

  /**
   * Dance on both feet.
   *
   * @returns The act with the moments `beat1` and so on, `up1` and so on half a beat later, and `stood`.
   */
  export function sway(props: ISway): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, stood: stoodAt, opens, seconds: tempo, overlap, passes, numbered = true, ends: last, closes, aside, trails: trailing = 0, sinks, free = [] },
    ) => {
      const stood: IAutoMovieInstantReference = stoodAt === undefined
        ? at("begin")
        : sharedMoment("@Dance/stood", stoodAt);
      const { placed, touches } = floorOf(body, "leg", stood);
      const ends = SIDES.flatMap((side) => FOOT_PARTS.filter((part) => !free.includes(`${side}${part}`)).map((
        part,
      ) => {
        const { from: _from, to: _to, sets: _sets, ...join } = touches(side, part, {}, { from: "begin", to: null, sets: null });
        return join;
      }));
      const [firstEnd, ...otherEnds] = ends;
      const lateral: boolean = aside !== undefined;
      const dips: boolean = sinks !== undefined;
      const far: boolean = lateral && last === "far";
      const still: boolean = !lateral && !dips;
      const seconds: IAutoMovieStagingNumber = still ? tempo : sharedNumber("@Dance/seconds", tempo);
      const rise = half(seconds);
      // Read the stationary opening and tempo once, whether or not the beats have public names.
      const span: IAutoMovieNumberSum = sum(passes, 0.5);
      const opened = at("clock/opened");
      const lastRise = at("clock/lastRise");
      const moments: StatementDraft[] = still
        ? [
            {
              type: "group", id: "clock",
              statements: located(location, [
                after("opened", at("begin", opens), 0),
                after("lastRise", at("clock/opened", sum({ value: seconds, factor: span })), 0),
              ]),
            },
            after("still", { type: "between", from: at("begin"), to: opened, share: 0.5 }, 0),
          ]
        : [after("still", at("way/enters/still"), 0)];
      if (numbered) {
        // Name the cycle positions themselves so the public clock follows their retiming.
        moments.push(still
          ? after("beat1", opened, 0)
          : after("beat1", at("way/enters/beat1"), 0));
        let beatNumber = 1;
        const pair = (up: IAutoMovieInstantReference, down: IAutoMovieInstantReference) => {
          moments.push(after(`up${beatNumber}`, up, 0));
          ++beatNumber;
          moments.push(after(`beat${beatNumber}`, down, 0));
        };
        for (let pass = 0; pass < passes; ++pass) {
          const visit = (name: string) => ({ ...at(`way/sways/way/${name}`), pass });
          if (still) {
            const pulse = (share: IAutoMovieNumberSum): IAutoMovieInstantReference =>
              ({ type: "between", from: opened, to: lastRise, share, of: span });
            pair(pulse(sum(pass, 0.5)), pulse(sum(pass, 1)));
          } else if (lateral) {
            pair(visit("riseOdd"), visit("dipEven"));
            pair(visit("riseEven"), visit("dipOdd"));
          } else pair(visit("rise"), visit("dip"));
        }
        if (far) pair(at("way/closes/riseTail"), at("way/closes/dipTail"));
        moments.push(still ? after(`up${beatNumber}`, lastRise, 0)
          : after(`up${beatNumber}`, at("way/closes/upTail"), 0));
      }
      moments.push(still
        ? after("stood", at("clock/lastRise", closes), 0)
        : after("stood", at("way/closes/stood"), 0), after("end", at("stood"), 0));
      if (still && firstEnd === undefined) return { moments, way: [] };
      const upright = placed({}, 0);
      const bearing: readonly StatementDraft[] = firstEnd === undefined ? [] : [
        AutoMovieMotionContact.bear({
          id: "stands",
          location,
          from: at("begin"),
          lasts: null,
          balanced: [bodyOf.id(body)],
          pose: still ? { root: upright, named: [], joints: [], free: [] } : UNSTATED,
          ends: [firstEnd, ...otherEnds],
        }),
      ];
      if (still) return { moments, way: bearing };
      // Every beat, the closing course and the cycle go to the same poses.
      const sideShift: IAutoMovieStagingNumber = sharedNumber("@Dance/aside", aside ?? 0);
      const trails: IAutoMovieStagingNumber = sharedNumber("@Dance/trails", trailing);
      const low: IAutoMovieNumberSum<IAutoMovieStagingNumber> = sum({ value: sharedNumber("@Dance/sinks", sinks ?? 0), factor: -1 });
      const dip = placed({ x: sideShift }, low);
      const passLeft = placed({ x: sum({ value: sideShift, factor: trails }) }, 0);
      const other = lateral && (far || passes > 0) ? {
        dip: placed({ x: sum({ value: sideShift, factor: -1 }) }, low),
        rise: placed({ x: sum({ value: sideShift, factor: [trails, -1] }) }, 0),
      } : null;
      const cycle = () => {
        const period: IAutoMovieStagingNumber = !lateral ? seconds : sum({ value: seconds, factor: 2 });
        const positions: readonly AutoMovieMotionPassage.IRepeat.IPosition[] = other === null
          ? [
            { name: "rise", share: 0.5, root: upright, named: [], bends: [] },
            { name: "dip", share: 1, root: dip, named: [], bends: [] },
          ]
          : [
            { name: "riseOdd", share: 0.25, root: passLeft, named: [], bends: [] },
            { name: "dipEven", share: 0.5, root: other.dip, named: [], bends: [] },
            { name: "riseEven", share: 0.75, root: other.rise, named: [], bends: [] },
            { name: "dipOdd", share: 1, root: dip, named: [], bends: [] },
          ];
        return AutoMovieMotionPassage.repeat({
          id: "sways", location, from: at("enters/beat1"), period: { least: period, most: period }, count: passes, numbered: false,
          parts: [{ id: "hips", phase: 0, overlap, contacts: [], joints: [], positions }],
        });
      };
      const tailBeats: readonly [AutoMovieMotionPassage.ICourse.IBeat, ...AutoMovieMotionPassage.ICourse.IBeat[]] = far
        ? [
          beat("riseTail", { type: "between", from: PASSAGE.at("begin"), to: PASSAGE.at("dipTail"), share: 0.5 }, { root: passLeft, sets: "begin" }),
          beat("dipTail", seconds, { after: "begin", root: other!.dip }),
          beat("upTail", rise, { root: other!.rise }),
          beat("stood", closes, { root: upright }),
        ]
        : [
          beat("upTail", rise, { root: passLeft, sets: "begin" }),
          beat("stood", closes, { root: upright }),
        ];
      return {
        moments,
        way: [
          ...bearing,
          AutoMovieMotionPassage.course({
            id: "enters",
            location,
            from: at("begin"),
            balanced: [],
            contacts: [],
            beats: [
              beat("still", { type: "between", from: PASSAGE.at("begin"), to: PASSAGE.at("beat1"), share: 0.5 }, { root: upright, sets: "begin" }),
              beat("beat1", opens, { after: "begin", root: dip }),
            ],
          }),
          ...(passes === 0 ? [] : [cycle()]),
          AutoMovieMotionPassage.course({
            id: "closes",
            location,
            from: at(passes === 0 ? "enters/beat1" : "sways/end"),
            balanced: [],
            contacts: [],
            beats: tailBeats,
          }),
        ],
      };
    });
  }
}

/** Places of the hips and the feet of a dancer. */
function floorOf(
  body: IAutoMovieMotionBody,
  by: AutoMovieMotionDance.ISteps["by"],
  stood: IAutoMovieInstantReference,
  spreads = spreadsOf(body),
) {
  const { leg, ways } = limbsOf(body);
  const wayFrom = (
    frame: IAutoMovieFrameReference,
    place: sized.IPlace<sized.INumber>,
  ): IAutoMovieFrameReference => AutoMovieMotionFrame.beside(frame, ways(by, place));
  return {
    leg, wayFrom,

    /** The hips at a place or facing a direction, with their height open when none is stated. */
    placed: (
      { x = 0, z = 0, turn = 0 }: AutoMovieMotionDance.IPlace<IAutoMovieStagingNumber>,
      rises?: IAutoMovieStagingNumber,
      open: boolean = false,
    ): IAutoMovieMotionPlacing => ({
      frame: AutoMovieMotionFrame.on(body), in: open ? AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood) : wayFrom(AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood), { x, z }),
      place: { ...(open ? {} : { x: 0, z: 0 }), ...(rises === undefined ? {} : { y: leg(rises) }) }, facing: turn, spread: spreads.going,
    }),

    /** A part of a sole on the ground where it is when the whole sole has gone to a place. */
    touches: (
      side: AutoMovieBodySide,
      part: foothold.End,
      { turn, ...place }: AutoMovieMotionDance.IPlace<IAutoMovieStagingNumber>,
      span: foothold.IFoothold["span"],
    ): IContact =>
      foothold({ body, stood, part: `${side}${part}`, goes: { ...ways(by, place), turn }, span }),
  };
}

/** The place of one footfall with one name for each quantity that its way and its supports read. */
function footed(
  index: number,
  { x, z, turn }: AutoMovieMotionDance.IPlace<IAutoMovieStagingNumber>,
): AutoMovieMotionDance.IPlace<IAutoMovieStagingNumber> {
  return {
    ...(x === undefined ? {} : { x: sharedNumber(`@Passage/step${index}.x`, x) }),
    ...(z === undefined ? {} : { z: sharedNumber(`@Passage/step${index}.z`, z) }),
    ...(turn === undefined ? {} : { turn: sharedNumber(`@Passage/step${index}.turn`, turn) }),
  };
}

/** Half of an authored time. */
function half(seconds: IAutoMovieStagingNumber): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return sum({ value: seconds, factor: 0.5 });
}
