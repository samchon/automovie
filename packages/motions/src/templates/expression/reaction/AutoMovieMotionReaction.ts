import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import type { IShown } from "../../../internal/expression/IShown";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { GIVINGS } from "../../../internal/reaction/GIVINGS";
import type { IGiving as Giving } from "../../../internal/reaction/IGiving";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { stanceWays } from "../../../internal/whole-body/stanceWays";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AutoMovieMotionSign } from "../expressive/AutoMovieMotionSign";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person who stands answers a fright, a push, a pull or a blow: gives way over both feet,
 * catches the weight with steps, or falls.
 *
 * How far the body goes is declared, and no force is asked for. A head that is struck aside is the
 * sign `struckAside`, a hop away is `AutoMovieMotionJump`, and `AutoMovieMotionFloor.up` gets up.
 */
export namespace AutoMovieMotionReaction {
  /** A way over the ground, one long, to the left and ahead of the body as it stands. */
  export interface IWay {
    readonly x: number;
    readonly z: number;
  }

  /** A way to give, as data. */
  export type IGiving = Giving;

  /** One that has a name. */
  export type Name = keyof typeof GIVINGS;

  interface IStands extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** When it stood where its places are counted from. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** Seconds from the begin until the body answers. A sixth of a second when absent. */
    readonly notices?: number;
  }

  /** Who gives way, and to where. */
  export interface IGive extends IStands {
    /**
     * `flinch` from a fright, `pulled` by a hand, `duck` below something, `brace` for a hit, or
     * `rocked` by one that the feet bear, or a way of the author's own.
     */
    readonly how: Name | IGiving;

    /** Where the trunk leans: away from what frightens, after what pulls, and toward what is braced for. */
    readonly way: IWay;

    /** How strongly, as a share of the degrees, lengths and weights. 1 when absent. */
    readonly share?: number;

    /** Until it has given way, how long it stays, and until it stands again, each counted from the one before. Those of its kind when absent. */
    readonly rises?: AutoMovieMotionWhen;
    readonly holds?: AutoMovieMotionWhen;
    readonly recovers?: AutoMovieMotionWhen;
  }

  /**
   * Give way over feet that stay, and stand again.
   *
   * @returns The act with the moments `begin`, `given`, `leaves` and `end`.
   */
  export function give(props: IGive): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, how, way, share = 1, stood = at("begin"), notices = NOTICES, rises, holds, recovers }) => {
      const { lean, goes, sinks = 0, bends = {}, hands, face = {}, times }: IGiving = typeof how === "string" ? GIVINGS[how] : how;
      const who = { body, stood };
      const there = limbsOf(body).legs({ x: share * goes * way.x, y: -share * sinks, z: share * goes * way.z });
      const shown: IShown = Object.fromEntries(Object.entries({
        // A positive abduction bends to the right.
        ...Object.fromEntries(["spine", "chest"].flatMap((link) => [[`${link}.flexion`, (lean / 2) * way.z], [`${link}.abduction`, (-lean / 2) * way.x]])), ...bends, ...face,
      }).map(([key, value]) => [key, share * value]));
      const [resting, given] = [valuesOf(body, still(shown)), valuesOf(body, shown)];
      const back: AutoMovieMotionWhen = recovers ?? times[2];
      return {
        moments: [...(["given", "leaves"] as const).map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), contacts: stands(who, null), balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
            beats: [beat("still", notices), ...beatsOf(who, [
              { name: "given", arrives: rises ?? times[0], hips: there, chest: null }, { name: "leaves", arrives: holds ?? times[1], hips: there, chest: null }, { name: "stands", arrives: back, hips: {}, chest: null },
            ])],
          }),
          AutoMovieMotionPosture.play({
            id: "leans", location, from: at("goes/still"), body: bodyOf.id(body), pace: { type: "keyed" },
            keys: [{ when: 0, values: resting }, { when: at("goes/given"), values: given }, { when: at("goes/leaves"), values: given }, { when: at("goes/stands"), values: resting }],
          }),
          // Both hands do the same, so either side says it.
          ...(hands === undefined ? [] : [AutoMovieMotionSign.give({
            id: "hands", location, from: at("goes/still"), body, side: "left", sign: hands, face: null, stood, times: { arrives: at("goes/given"), lasts: at("goes/leaves"), back: typeof back === "number" ? back : times[2] },
          })]),
        ],
      };
    });
  }

  /** One step after the weight. */
  export interface IStep {
    readonly side: AutoMovieHumanSide;

    /** Legs along the way from where that foot stood at first. */
    readonly goes: number;
  }

  /** Who is pushed off balance, and which steps catch the weight. */
  export interface IStagger extends IStands {
    /** Where the push drives the body. */
    readonly way: IWay;

    /**
     * The steps in order. The right foot and then the left one a third of a leg along when absent.
     *
     * @minItems 1
     */
    readonly steps?: readonly [IStep, ...IStep[]];

    /** Seconds until the first foot leaves, of half a step, and until the body stands quietly. */
    readonly tips?: number;
    readonly swings?: number;
    readonly settles?: number;
  }

  /**
   * Tip over the feet, step after the weight until it is caught, and stand there.
   *
   * @returns The act with the moments `begin`, `still`, `tipped`, `lifts0` and `caught0` and so on
   *   for each step, `stands` and `end`.
   */
  export function stagger({ body, way, steps = STEPS, tips = 0.18, swings = 0.13, settles = 0.6, stood, notices = NOTICES, ...start }: IStagger): IAutoMovieStagingGroup {
    const who = { body, stood: stood ?? start.from };
    const { legs } = limbsOf(body);
    const { footing, footRaised } = standsOn(who);
    const { placed } = stanceWays(who);
    const along = (far: number, y?: number): sized.IShift => legs({ x: way.x * far, z: way.z * far, ...(y === undefined ? {} : { y }) });
    /** Legs along the way of a foot after so many steps, and of the middle between both. */
    const gone = (side: AutoMovieHumanSide, count: number): number => steps.slice(0, count).filter((step) => step.side === side).at(-1)?.goes ?? 0;
    const middle = (count: number): number => (gone("left", count) + gone("right", count)) / 2;
    const leaving = (index: number): string => (index === 0 ? "tipped" : `caught${index - 1}`);
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [beat("still", notices), ...beatsOf(who, [
        { name: "tipped", arrives: tips, hips: along(0.07, -0.02), chest: along(0.1) },
        ...steps.flatMap(({ side, goes }, index) => [
          { name: `lifts${index}`, arrives: swings, hips: along(middle(index) + 0.13, -0.03), feet: [footRaised(side, along((gone(side, index) + goes) / 2, 0.05))] },
          { name: `caught${index}`, arrives: swings, hips: along(middle(index + 1) + 0.04, -0.05) },
        ]),
        { name: "stands", arrives: settles, hips: along(middle(steps.length)) },
      ])],
      contacts: SIDES.flatMap((side): readonly IContact[] => {
        const own: readonly number[] = steps.flatMap((step, index) => (step.side === side ? [index] : []));
        const leaves = (order: number): string | null => (own[order] === undefined ? null : leaving(own[order]));
        return [
          ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: leaves(0), sets: null })),
          ...own.map((index, order) => placed(side, along(steps[index]!.goes), { from: `caught${index}`, to: leaves(order + 1), sets: null })),
        ];
      }),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }, { bodies: [bodyOf.id(body)], from: "stands", to: null }],
    });
  }

  /** Who falls. */
  export interface IFall extends IStands {
    /** `back`, onto the seat behind the feet and then onto the back. `front`, over both knees and both palms onto the front. */
    readonly onto: "back" | "front";

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. Between both soles as they stood when absent. */
    readonly ground?: IAutoMovieFrameReference;
  }

  /**
   * Fall and stay on the ground.
   *
   * @returns The act with the moments `begin`, `still`, `seated`, `rolls` and `supine`, or `kneels`,
   *   `braced` and `prone`, and `end`.
   */
  export function fall({ body, onto, ground, stood, notices = NOTICES, ...start }: IFall): IAutoMovieStagingGroup {
    const who = { body, stood: stood ?? start.from };
    const { leg, legs } = limbsOf(body);
    const { footing } = standsOn(who);
    const ways = floorWays({ ...who, act: start.id, ground: ground ?? underFeet(body, who.stood) });
    const falls: Pick<floorWays.IWay, "contacts"> & { readonly positions: readonly beatsOf.IPosition[] } = onto === "back" ? {
      positions: [
        { ...ways.sitting(), name: "seated", arrives: 0.45 }, { name: "rolls", arrives: 0.2, hips: ways.lying().hips, chest: legs({ z: -0.79 }), feet: [ways.chestUp(leg(0.29))] }, { ...ways.lying(), name: "supine", arrives: 0.2 },
      ],
      contacts: [
        ...stands(who, null), ways.lain("seat", { from: "seated", to: null, sets: "still" }), ways.lain("lowerBack", { from: "rolls", to: null, sets: "seated" }),
        ...["upperBack", "headBack"].map((part) => ways.lain(part, { from: "supine", to: null, sets: "rolls" })),
      ],
    } : {
      positions: [
        { name: "kneels", arrives: 0.4, hips: legs({ y: -0.49, z: 0.5 }), chest: legs({ z: 0.66 }) }, { name: "braced", arrives: 0.2, hips: legs({ y: -0.53, z: 0.64 }), chest: legs({ z: 0.94 }) },
        { ...ways.flat(), hips: legs({ y: -0.89, z: 0.94 }), chest: legs({ z: 1.27 }), name: "prone", arrives: 0.2 },
      ],
      contacts: [
        ...SIDES.flatMap((side) => [
          footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), ways.tucked(side, 0, { from: "begin", to: null, sets: null }), ways.knee(side, leg(0.51), { from: "kneels", to: "braced", sets: "still" }),
          ways.palm(side, legs({ x: 0.24, z: 1.15 }), { from: "braced", to: null, sets: "kneels" }),
        ]),
        ...["abdomen", "sternum"].map((part) => ways.lain(part, { from: "prone", to: null, sets: "braced" })),
      ],
    };
    return AutoMovieMotionPassage.course({
      ...start, beats: [beat("still", notices), ...beatsOf(who, falls.positions)], contacts: falls.contacts, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }],
    });
  }
}

/** Both feet where they stood, until a beat or to the end. */
function stands(who: standsOn.IStanding, to: string | null): readonly IContact[] {
  const { footing } = standsOn(who);
  return SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to, sets: null })));
}

/** Seconds until somebody answers what they did not expect. */
const NOTICES: number = 0.16;

/** The usual steps. */
const STEPS: readonly [AutoMovieMotionReaction.IStep, ...AutoMovieMotionReaction.IStep[]] = [{ side: "right", goes: 0.35 }, { side: "left", goes: 0.35 }];
