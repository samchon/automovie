import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { PASSAGE } from "../../../internal/statement/PASSAGE";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { held } from "../../../internal/statement/held";
import { labelled } from "../../../internal/statement/labelled";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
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
  export interface IPlace {
    readonly x?: number;
    readonly z?: number;
    readonly turn?: number;
  }

  /** Who dances. */
  export interface IDancer {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which the dancer stands where all places are counted from. That of the begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** One footfall. */
  export interface IStep {
    /** Its name, which is the moment at which the foot comes down. The foot leaves at `off <name>`. */
    readonly name: string;

    /** Seconds from the begin of the act. */
    readonly at: number;
    readonly side: AutoMovieBodySide;

    /** Where the foot comes to. */
    readonly foot: IPlace;

    /** Where the hips are then. Open over the bearing foot when absent. */
    readonly hips?: IPlace;

    /** Degrees to the left the hips face when `hips` is absent. 0 when absent. */
    readonly facing?: number;

    /** Legs by which the hips are higher than in a stand, negative when lower. Open when absent. */
    readonly rises?: number;

    /**
     * Seconds for which this foot is in the air before it comes down. That of the dance when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly air?: number;

    /** Whether only the ball of the foot comes down. */
    readonly ball?: boolean;
  }

  /** A dance of steps. */
  export interface ISteps extends IAutoMovieMotionStart, IDancer {
    /** What the places of the steps are counted in: legs of the dancer, or metres of the scene where a floor says where they are. */
    readonly by: "leg" | "scene";

    /**
     * The footfalls in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Legs by which a foot is lifted on its way. */
    readonly lift: number;

    /**
     * Seconds for which a foot is in the air before it comes down, where a step states none.
     *
     * @exclusiveMinimum 0
     */
    readonly air: number;

    /** Seconds from the last footfall to a quiet stand, the moment `stood`. `null`, the body stays as the last step leaves it. */
    readonly closes: number | null;

    /** Degrees to the left the hips face at `stood` when `closes` is not `null`. 0 when absent. */
    readonly endFacing?: number;
  }

  /** Step by step. Each foot stays where it came down until its next step. */
  export function steps(
    { body, by, stood: stoodAt, steps: falls, lift, air, closes, endFacing = 0, ...start }: ISteps,
  ): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = stoodAt ?? start.from;
    const { leg, placed, touches, wayFrom } = floorOf(body, by, stood);
    const { massOver } = standsOn({ body, stood });
    const spreads = spreadsOf(body);
    const bearing = new Map<AutoMovieBodySide, string>();
    const [first, ...others] = falls.flatMap(
      (
        { name, at: comes, side, foot: to, hips: stated, facing: stepFacing = 0, rises, air: stepAir },
        index,
      ) => {
        const last: number = falls[index - 1]?.at ?? 0;
        const rising: IAutoMovieNumberSum<IAutoMovieStagingNumber> = half(stepAir ?? air);
        const sole = onPart(body, `${side}Sole`);
        // The foot that stays carries the transfer. A heel that has not
        // come down cannot contribute to its centre of support.
        const other = otherOf(side);
        const support = bearing.get(other) ?? `${other}Sole`;
        const landed = falls[index]!.ball ? `${side}ToePads` : `${side}Sole`;
        bearing.set(side, landed);
        return [
          beat(
            `off ${name}`,
            sum(
              comes,
              { value: stepAir ?? air, factor: -1 },
              { value: last, factor: -1 },
            ),
            {
              ...(index === 0 ? { root: placed({}, undefined, true), sets: "begin" } : {}),
              named: [massOver({ [support]: 1 })],
            },
          ),
          beat(`mid ${name}`, rising, {
            sets: `off ${name}`,
            named: [
              {
                frame: sole,
                in: {
                  type: "aligned",
                  place: {
                    type: "between",
                    members: [
                      { frame: held(sole, PASSAGE.at(`off ${name}`)), weight: 0.5 },
                      { frame: wayFrom(levelAt(held(sole, stood), { body, stood }), to), weight: 0.5 },
                    ],
                  },
                  attitude: held(onPart(body), stood),
                },
                place: { x: 0, y: leg(lift), z: 0 },
                spread: spreads.sole,
              },
            ],
          }),
          beat(
            name,
            rising,
            stated === undefined
              ? {
                  root: placed({ turn: stepFacing }, rises, true),
                  named: [massOver({ [landed]: 1 })],
                }
              : { root: placed(stated, rises) },
          ),
        ];
      },
    );
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [first!, ...others, ...(closes === null ? [] : [beat("stood", closes, { root: placed({ turn: endFacing }, undefined, true), named: [massOver({ leftSole: 0.5, rightSole: 0.5 })] })])],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: `off ${falls[0].name}` }, ...(closes === null ? [] : [{ bodies: [bodyOf.id(body)] as const, from: "stood", to: null }])],
      contacts: SIDES.flatMap((side): readonly IContact[] => {
        const own = falls.flatMap(({ side: foot, name, ball = false }, index) => (foot === side ? [{ name, ball, index }] : []));
        const leaves = (order: number): string | null => (own[order] === undefined ? null : `off ${own[order]!.name}`);
        return [
          ...FOOT_PARTS.map((part) => touches(side, part, {}, { from: "begin", to: leaves(0), sets: null })),
          ...own.flatMap((
            { name, ball, index },
            order,
          ): readonly IContact[] => {
            const foot: IPlace = falls[index]!.foot;
            return [
              touches(side, ball ? "ToePads" : "Sole", foot, { from: name, to: leaves(order + 1), sets: null }),
              // A heel that was up comes down at the end.
              ...(ball && leaves(order + 1) === null && closes !== null ? [touches(side, "Heel", foot, { from: "stood", to: null, sets: name })] : []),
            ];
          }),
        ];
      }),
    });
  }

  /** Both feet stay and the hips go somewhere on each beat. */
  export interface ISway extends IAutoMovieMotionStart, IDancer {
    /**
     * Seconds until the first beat, and from one beat to the next. Both are halved across entry and
     * cycle beats, so a drawn number is drawn once `per: "body"`.
     */
    readonly opens: IAutoMovieStagingNumber;
    readonly seconds: IAutoMovieStagingNumber;

    /**
     * How often the hips go away from the first beat and come back to it. With `aside`, they come
     * back over the beat on the other side, else over the rise between two beats.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly passes: number;

    /** With `far`, one more beat on the other side is the last one. Only for hips that go `aside`. */
    readonly ends?: "far";

    /** Seconds from the last rise to a quiet stand, the moment `stood`. */
    readonly closes: IAutoMovieStagingNumber;

    /** Legs by which the hips are to the left on the first beat, and to the right on the one after it. */
    readonly aside?: number;

    /** Share of `aside` that the hips still are on the side they leave when they are highest. They are over the middle when absent. */
    readonly trails?: number;

    /** Legs by which the hips are lower on a beat. */
    readonly sinks?: number;

    /** Parts of the feet that do not touch, such as `leftToePads` of toes that tap. */
    readonly free?: readonly string[];
  }

  /**
   * Dance on both feet.
   *
   * @returns The act with the moments `beat1` and so on, `up1` and so on half a beat later, and `stood`.
   */
  export function sway(props: ISway): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, stood: stoodAt, opens, seconds, passes, ends: last, closes, aside, trails = 0, sinks, free = [] },
    ) => {
      const stood: IAutoMovieInstantReference = stoodAt ?? at("begin");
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
      // Every pass has the beat on the other side and the one that it comes back to.
      const beats: readonly string[] = ["first", ...Array.from({ length: passes }, () => (!lateral ? ["back"] : ["over", "back"])).flat(), ...(far ? ["over"] : [])]
        .map((_, index) => String(index + 1));
      const moments: readonly StatementDraft[] = [
        after("still", at("begin"), half(opens)),
        ...beats.flatMap((name, index) => [
          index === 0 ? after(`beat${name}`, at("begin"), opens) : after(`beat${name}`, at(`beat${beats[index - 1]}`), seconds),
          after(`up${name}`, at(`beat${name}`), half(seconds)),
        ]),
        after("stood", at(`up${beats.at(-1)}`), closes),
        after("end", at("stood"), 0),
      ];
      const stillPose = { root: placed({}, 0), named: [], joints: [], free: [] };
      const bearing: readonly StatementDraft[] = firstEnd === undefined ? [] : [
        AutoMovieMotionContact.bear({
          id: "stands",
          location,
          from: at("begin"),
          lasts: null,
          balanced: [bodyOf.id(body)],
          pose: !lateral && !dips ? stillPose : UNSTATED,
          ends: [firstEnd, ...otherEnds],
        }),
      ];
      if (!lateral && !dips) return { moments, way: bearing };
      const sideShift: number = aside ?? 0;
      const sinkShift: number = sinks ?? 0;
      const period: IAutoMovieStagingNumber = !lateral ? seconds : sum({ value: seconds, factor: 2 });
      const low: IAutoMovieNumberSum = sum({ value: sinkShift, factor: -1 });
      const right: IAutoMovieNumberSum = sum({ value: sideShift, factor: -1 });
      const passesLeft: IAutoMovieNumberSum = sum({ value: sideShift, factor: trails });
      const passesRight: IAutoMovieNumberSum = sum({ value: sideShift, factor: [trails, -1] });
      const cyclePositions: readonly AutoMovieMotionPassage.IRepeat.IPosition[] = !lateral
        ? [
          { name: "rise", share: 0.5, root: placed({}, 0), named: [], bends: [] },
          { name: "dip", share: 1, root: placed({}, low), named: [], bends: [] },
        ]
        : [
          { name: "riseOdd", share: 0.25, root: placed({ x: passesLeft }, 0), named: [], bends: [] },
          { name: "dipEven", share: 0.5, root: placed({ x: right }, low), named: [], bends: [] },
          { name: "riseEven", share: 0.75, root: placed({ x: passesRight }, 0), named: [], bends: [] },
          { name: "dipOdd", share: 1, root: placed({ x: sideShift }, low), named: [], bends: [] },
        ];
      const tailBeats: readonly [AutoMovieMotionPassage.ICourse.IBeat, ...AutoMovieMotionPassage.ICourse.IBeat[]] = far
        ? [
          beat("riseTail", half(seconds), { root: placed({ x: passesLeft }, 0), sets: "begin" }),
          beat("dipTail", half(seconds), { root: placed({ x: right }, low) }),
          beat("upTail", half(seconds), { root: placed({ x: passesRight }, 0) }),
          beat("stood", closes, { root: placed({}, 0) }),
        ]
        : [
          beat("upTail", half(seconds), { root: placed({ x: passesLeft }, 0), sets: "begin" }),
          beat("stood", closes, { root: placed({}, 0) }),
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
            beats: [beat("still", half(opens), { root: placed({}, 0), sets: "begin" }), beat("beat1", half(opens), { root: placed({ x: sideShift }, low) })],
          }),
          ...(passes === 0 ? [] : [AutoMovieMotionPassage.repeat({
            id: "sways",
            location,
            from: at("enters/beat1"),
            period: { least: period, most: period },
            count: passes,
            parts: [{ id: "hips", phase: 0, contacts: [], joints: [], positions: cyclePositions }],
          })]),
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
) {
  const { leg, ways } = limbsOf(body);
  const spreads = spreadsOf(body);
  const wayFrom = (
    frame: IAutoMovieFrameReference,
    place: sized.IPlace<sized.IShare>,
  ): IAutoMovieFrameReference => shifted(frame, ways(by, place));
  return {
    leg, wayFrom,

    /** The hips at a place or facing a direction, with their height open when none is stated. */
    placed: (
      { x = 0, z = 0, turn = 0 }: Pick<sized.IPlace<sized.IShare>, "x" | "z"> & { readonly turn?: sized.IShare },
      rises?: sized.IShare,
      open: boolean = false,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(body), in: open ? held(onPart(body), stood) : wayFrom(held(onPart(body), stood), { x, z }),
      place: { ...(open ? {} : { x: 0, z: 0 }), ...(rises === undefined ? {} : { y: leg(rises) }) }, facing: turn, spread: spreads.going,
    }),

    /** A part of a sole on the ground where it is when the whole sole has gone to a place. */
    touches: (
      side: AutoMovieBodySide,
      part: foothold.End,
      { turn, ...place }: AutoMovieMotionDance.IPlace,
      span: foothold.IFoothold["span"],
    ): IContact =>
      foothold({ body, stood, part: `${side}${part}`, goes: { ...ways(by, place), turn }, span }),
  };
}

/** Half of an authored time. */
function half(seconds: IAutoMovieStagingNumber): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return sum({ value: seconds, factor: 0.5 });
}
