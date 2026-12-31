import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IShown } from "../../../internal/expression/IShown";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { grip } from "../../../internal/handling/grip";
import * as iSign from "../../../internal/sign/ISign";
import { SIGNS } from "../../../internal/sign/SIGNS";
import { AHEAD } from "../../../internal/statement/AHEAD";
import { OPEN } from "../../../internal/statement/OPEN";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { UP } from "../../../internal/statement/UP";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { comes } from "../../../internal/statement/comes";
import { facing } from "../../../internal/statement/facing";
import { labelled } from "../../../internal/statement/labelled";
import { onPart } from "../../../internal/statement/onPart";
import { sharedDirections } from "../../../internal/statement/sharedDirections";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import type { IFingers } from "../../../internal/whole-body/IFingers";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { sideOfPart } from "../../../internal/whole-body/sideOfPart";
import { sized } from "../../../internal/whole-body/sized";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionAttention } from "../../interaction/social/AutoMovieMotionAttention";
import { AutoMovieMotionGesture } from "./AutoMovieMotionGesture";

const { act, at } = labelled("Sign");
const gesture = labelled("Gesture");

/**
 * The usual signs by their names, for every body with the arms and the head of a person.
 *
 * Strokes that an author places are `AutoMovieMotionGesture`, and the feet stand by
 * `AutoMovieMotionStance.still`, a walk or a seat beside the sign.
 */
export namespace AutoMovieMotionSign {
  /** A sign as data, in plain numbers or in those that an act may draw or read from a table. */
  export type ISign<Quantity extends IAutoMovieStagingNumber = number> = iSign.ISign<Quantity>;
  export namespace ISign {
    export type ITimes = iSign.ISign.ITimes;
    export type IPose<Quantity extends IAutoMovieStagingNumber = number> = iSign.ISign.IPose<Quantity>;
    export type IHand<Quantity extends IAutoMovieStagingNumber = number> = iSign.ISign.IHand<Quantity>;
    export type IPlace<Quantity extends IAutoMovieStagingNumber = number> = iSign.ISign.IPlace<Quantity>;
    export type IMeet<Quantity extends IAutoMovieStagingNumber = number> = iSign.ISign.IMeet<Quantity>;
  }

  /** A sign that has a name. */
  export type Name = keyof typeof SIGNS;

  /** Complete authored timing of a sign. */
  export interface IResolvedTimes {
    readonly arrives: AutoMovieMotionWhen;
    /**
     * How often it goes to the far pose and comes back.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly passes: number;
    /** With `far`, it goes there once more and stands there at last. */
    readonly ends?: "far";
    /** Seconds of one pass there and back. All visits of this sign share one period. */
    readonly cycle: IAutoMovieStagingNumber;
    /** Share of the bends that is left each time it comes back. 1, it does not fade. */
    readonly keep: IAutoMovieStagingNumber;
    /**
     * Share of each way between both poses by which bends and fingers that go there and back set
     * out before they arrive. 0, they stop at each pose. It has no effect on fewer than two passes.
     *
     * @minimum 0
     * @maximum 0.5
     */
    readonly overlap: IAutoMovieStagingNumber;
    /** How long it stands at last. */
    readonly lasts: AutoMovieMotionWhen;
    /** Seconds to return, a shared arrival moment, or `null` to stay. */
    readonly back: IAutoMovieStagingNumber | IAutoMovieInstantReference | null;
  }

  /** Who gives which sign, and when. */
  export type IGive = IGiving & IPhrase.ISaid;

  interface IGiving extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The hand that leads, or the side to which the head goes first. Where both hands do the same, either one says it. */
    readonly side: AutoMovieBodySide;

    /** Whether the other hand does the same. As the sign has it when absent. */
    readonly both?: boolean;

    /** Weights of the face that replace those of the sign. `null`, further statements or nobody say them. */
    readonly face?: IShown<IAutoMovieStagingNumber> | null;

    /** What the eyes are on until it leaves, such as the one it is for. */
    readonly toward?: IAutoMovieFrameReference;

    /** When the hands were where they go back to. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /**
   * Give a sign once and go back.
   *
   * @returns The act with the moments `begin`, `shown`, `leaves` and `end`.
   */
  export function give(props: IGive): IAutoMovieStagingGroup {
    const given = { ...props };
    return shown({
      ...given,
      names: { shown: () => "shown", leaves: () => "leaves" },
      signs: [given],
    });
  }

  /** Signs that follow each other. */
  export interface IPhrase extends Omit<IGiving, "both" | "face"> {
    /**
     * The signs in order, each with what it has of its own. A hand goes from one to the next, and
     * home at the end of the last one, in the time that this one goes back.
     *
     * @minItems 1
     */
    readonly signs: readonly [IPhrase.ISaid, ...IPhrase.ISaid[]];
  }
  export namespace IPhrase {
    /** A pass or a final half pass requires a second pose. */
    export type ISaid = Pick<IGiving, "both" | "face"> & (
      | { readonly sign: Name | ISign<IAutoMovieStagingNumber>; readonly times: IResolvedTimes & { readonly passes: 0; readonly ends?: never; readonly keep: 1 } }
      | { readonly sign: RepeatedName | (ISign<IAutoMovieStagingNumber> & Required<Pick<ISign<IAutoMovieStagingNumber>, "far">>); readonly times: IResolvedTimes }
    );

    type RepeatedName = {
      [K in Name]: (typeof SIGNS)[K] extends { readonly far: ISign.IPose } ? K : never;
    }[Name];
  }

  /**
   * Give signs one after another: points counted on the fingers, a word that is spelled, a
   * sentence of a sign language, a thing that is gathered and thrown away.
   *
   * @returns The act with the moments `begin` and `end`, and `shown0` and `leaves0` and so on for each sign.
   */
  export function phrase(props: IPhrase): IAutoMovieStagingGroup {
    return shown({
      ...props,
      names: {
        shown: (index) => `shown${index}`,
        leaves: (index) => `leaves${index}`,
      },
    });
  }

  /** A finger, a palm, a thumb and a finger as a gun, or a thumb that is directed at something. */
  export type IPoint = IAutoMovieMotionStart & {
    readonly body: IAutoMovieMotionBody;

    /** What it is directed at. */
    readonly toward: IAutoMovieFrameReference;

    /** The hand that points. */
    readonly side: AutoMovieBodySide;

    /** When it points there, counted from the begin, and how long. */
    readonly arrives: AutoMovieMotionWhen;
    readonly lasts: AutoMovieMotionWhen;

    /** Seconds in which the hand goes back, a shared arrival moment, or `null` to stay. */
    readonly back: IAutoMovieStagingNumber | IAutoMovieInstantReference | null;

    /** Angular tolerance in degrees for the pointing aim. */
    readonly within: { readonly aim: IAutoMovieStagingNumber };

    /** When the hand was where it goes back to. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  } & (
    | {
        readonly with: "palm";
        /** World-aligned offset and angular tolerance in degrees for turning the open palm upright. */
        readonly palmUp: { readonly shift: IAutoMovieVector3; readonly within: IAutoMovieStagingNumber };
      }
    | { readonly with: "index" | "gun" | "thumb"; readonly palmUp?: never }
  );

  /**
   * Point at something. A thumb points from chest height. How far the arm is stretched follows from the joints.
   *
   * @returns The act with the moments `begin`, `stroke0`, `left0` and `end`.
   */
  export function point(
    { body, toward, side, with: by, arrives, lasts: stays, back, within, palmUp, stood, ...start }: IPoint,
  ): IAutoMovieStagingGroup {
    const palm = by === "palm";
    const pointed = gesture.at("stroke0");
    return AutoMovieMotionGesture.gesture({
      ...start, stance: UNSTATED, strokes: [{
        arrives, lasts: stays, shakes: [], shape: grip.shape({ body, side }, POINTED[by]),
        // A hanging hand can already point its thumb forward. Show the
        // hand at the chest and leave its reach and turns to the aim.
        places: by === "thumb" ? [{
          end: onPart(body, `${side}Palm`), target: onPart(body, "chest"),
          hold: { x: OPEN, z: OPEN }, stance: UNSTATED,
        }] : [],
      }],
      aims: [
        { frame: onPart(body, `${side}${palm ? "Palm" : by === "thumb" ? "ThumbTip" : "IndexTip"}`), axis: palm ? AHEAD : UP, toward, within: within.aim, arrives: pointed },
        // An open palm is turned up, as far as the arm allows.
        ...(palm ? [{ frame: onPart(body, `${side}Palm`), axis: UP, toward: shifted({ type: "aligned", place: onPart(body, `${side}Palm`), attitude: { type: "world" } }, palmUp?.shift), within: palmUp?.within, arrives: pointed }] : []),
      ],
      returns: back === null ? [] : [grip.home({ body, side, stood: homeOrigin(stood), arrives: back })],
    });
  }

  /** A length between both palms. */
  export interface ISize extends Omit<
    IPoint,
    "toward" | "side" | "with" | "within" | "palmUp"
  > {
    /** Metres between the palms, true to what is meant. */
    readonly metres: IAutoMovieStagingNumber;

    /** Second length and transition time when the shown size changes. */
    readonly to?: { readonly metres: IAutoMovieStagingNumber; readonly arrives: AutoMovieMotionWhen };

    /** The hands: flat beside a length, or cupped round a ball. */
    readonly fingers: grip.Shape;

    /** Where the palms are held before the chest, in arm shares. */
    readonly place: { readonly up: IAutoMovieStagingNumber; readonly ahead: IAutoMovieStagingNumber };
  }

  /**
   * Show between both palms how large something is, true to scale.
   *
   * @returns The act with the moments `begin`, `stroke0`, `left0` and `end`, and `stroke1` and `left1` where the size changes.
   */
  export function size(
    { body, metres, to, fingers, place, arrives, lasts: stays, back, stood, ...start }: ISize,
  ): IAutoMovieStagingGroup {
    const { armSpan } = limbsOf(body);
    const up = sized.of(armSpan, sharedNumber("@Gesture/sizeUp", place.up));
    const ahead = sized.of(armSpan, sharedNumber("@Gesture/sizeAhead", place.ahead));
    const width = sharedNumber("@Gesture/sizeWidth", metres);
    const origin = homeOrigin(stood);
    const apart = (
      distance: IAutoMovieStagingNumber,
      when: AutoMovieMotionWhen,
      stands: AutoMovieMotionWhen,
    ): AutoMovieMotionGesture.IStroke => ({
      arrives: when,
      lasts: stands,
      shakes: [],
      shape: SIDES.flatMap((side) => grip.shape({ body, side }, fingers)),
      places: SIDES.map((side) => ({
        end: onPart(body, `${side}Palm`),
        hold: NEARLY,
        stance: UNSTATED,
        target: grip.placeFor({
          body,
          side,
          out: sum({ value: distance, factor: 0.5 }),
          up,
          ahead,
          ...BESIDE,
        }),
      })),
    });
    return AutoMovieMotionGesture.gesture({
      ...start,
      aims: [],
      stance: UNSTATED,
      strokes: to === undefined
        ? [apart(width, arrives, stays)]
        : [apart(width, arrives, 0), apart(sharedNumber("@Gesture/sizeTo", to.metres), to.arrives, stays)],
      returns: back === null
        ? []
        : SIDES.map((side, index) =>
            grip.home({
              body, side, stood: origin,
              arrives: index === 0 ? back : gesture.at("returns0/arrival"),
            }),
          ),
    });
  }
}

/** The palms return to one observation of the hands. */
function homeOrigin(
  stood?: IAutoMovieInstantReference,
): IAutoMovieInstantReference {
  return stood === undefined ? gesture.at("begin") : sharedMoment("@Gesture/stood", stood);
}

/** Signs in turn, whose moments have names of their own. */
interface IShow extends AutoMovieMotionSign.IPhrase {
  readonly names: { readonly shown: (index: number) => string; readonly leaves: (
    index: number,
  ) => string
  };
}

/** A pose whose quantities may be drawn or read from a table. */
type Pose = iSign.ISign.IPose<IAutoMovieStagingNumber>;

/** One sign and the distinct poses it visits. */
interface ISaid {
  readonly times: AutoMovieMotionSign.IResolvedTimes;
  /** Period as referenced by the release in the outer group. */
  readonly period: IAutoMovieStagingNumber;
  readonly near: Pose;
  readonly far: Pose | null;
  readonly roles: readonly Role[];

  readonly face: IShown<IAutoMovieStagingNumber>;
  readonly looks: string | undefined;
}

function shown(props: IShow): IAutoMovieStagingGroup {
  const { location } = props;
  return act(props, (
    { body, signs, names, side, toward: target, stood: origin = at("begin") },
  ) => {
    const stood = sharedMoment("@Sign/stood", origin);
    const toward = target === undefined ? undefined : sharedFrame("@Sign/toward", target);
    const said: readonly ISaid[] = signs.map(posed);
    const back = said.at(-1)!.times.back;
    const from = (index: number): IAutoMovieInstantNamed => at(index === 0 ? "begin" : names.leaves(index - 1));
    const shows = (index: number): IAutoMovieInstantNamed => at(names.shown(index));
    const left = (index: number): IAutoMovieInstantNamed => at(names.leaves(index));
    /** The moment at which a sign has gone there and back as often as it does. */
    const rode = (
      { times: { passes, ends }, period, far }: ISaid,
      index: number,
    ): IAutoMovieInstantNamed =>
      far === null ? shows(index) : visitAt(shows(index), period, passes, ends === "far");
    // Only the outer end reads the return duration or instant.
    const homeAt = back === null ? null : at("end");
    const homes = homeAt === null ? [] : ROLES.filter((role) => said.some((one) => one.roles.includes(role))).map((role) => grip.home({ body, side: sideOf(role, side), stood, arrives: homeAt }));
    return {
      moments: [
        ...said.flatMap((one, index): readonly StatementDraft[] => [
          comes(names.shown(index), from(index), one.times.arrives),
          comes(names.leaves(index), rode(one, index), one.times.lasts),
        ]),
        back === null ? after("end", left(said.length - 1), 0) : comes("end", left(said.length - 1), back),
      ],
      way: [
        ...said.flatMap((one, index): readonly StatementDraft[] => {
          const { times: { passes, cycle, overlap, ends, lasts }, near, far, roles, looks } = one;
          // What stands for a while is a touch, and what only passes is a place.
          const touches: boolean = far === null && lasts !== 0;
          const suffix: string = said.length === 1 ? "" : String(index);
          const seen: IAutoMovieFrameReference | null = toward ?? (looks === undefined ? null : onPart(body, iSign.ISign.named(looks, side)));
          const homeReturns = said.length === 1 ? homes : [];
          const placesOf = (
            pose: Pose,
          ): AutoMovieMotionGesture.IStroke["places"] => [
            ...roles.flatMap((role) => placed(body, side, role, pose[role]?.at)),
            ...(touches ? [] : (pose.meets ?? []).map((
              { end, hold = TURNED, ...meet },
            ) => ({ end: onPart(body, iSign.ISign.named(end, side)), target: facing(skin(body, side, meet)), hold, stance: UNSTATED }))),
          ];
          const cyclic: boolean = far !== null && passes > 1;
          const hasPlaces = roles.length > 0 || (!touches && (near.meets?.length || far?.meets?.length));
          const motion: readonly StatementDraft[] = !hasPlaces ? [] : cyclic
            ? periodicHand({ location, body, side, suffix, roles, from: from(index), shows: shows(index), left: left(index), passes, cycle, overlap, ends, lasts, near, far: far!, placesOf, homeReturns })
            : (() => {
              // A finger shape first stated at the last visit belongs to that stroke alone.
              const { kept, moving } = fingerRoles(one);
              const stroke = (
                pose: Pose,
                arrives: IAutoMovieInstantNamed,
                last: boolean,
              ): AutoMovieMotionGesture.IStroke => ({
                arrives, lasts: last && lasts !== 0 ? left(index) : 0, shakes: [],
                places: placesOf(pose),
                shape: moving.flatMap((role) => grip.bends({ body, side: sideOf(role, side) }, pose[role]?.fingers ?? {})),
              });
              const first = shows(index);
              const strokes: [AutoMovieMotionGesture.IStroke, ...AutoMovieMotionGesture.IStroke[]] = [stroke(near, first, far === null)];
              if (far !== null) {
                strokes.push(stroke(far, visitAt(first, cycle, 0, true), passes === 0));
                if (passes !== 0) {
                  strokes.push(stroke(near, visitAt(first, cycle, 1, false), ends !== "far"));
                  if (ends === "far") strokes.push(stroke(far, visitAt(first, cycle, 1, true), true));
                }
              }
              return [
                AutoMovieMotionGesture.gesture({
                  id: `strokes${suffix}`, location, from: from(index), strokes, aims: [], stance: UNSTATED, returns: homeReturns,
                }),
                ...kept.flatMap((
                  { role, order, fingers },
                ): readonly StatementDraft[] => {
                  const [bend, ...more] = grip.bends({ body, side: sideOf(role, side) }, fingers);
                  return bend === undefined ? [] : [AutoMovieMotionPosture.show({
                    id: `${role}Shape${suffix}`, location, from: order === 0 ? from(index) : at(`strokes${suffix}/left${order - 1}`), bends: [bend, ...more],
                    arrives: order === 0 ? shows(index) : at(`strokes${suffix}/stroke${order}`), lasts: left(index),
                  })];
                }),
              ];
            })();
          return [
            ...motion,
            ...(touches ? (near.meets ?? []) : []).map((
              { end, hold = TURNED, ...meet },
              order,
            ): StatementDraft => AutoMovieMotionContact.rest({
              id: `meets${suffix}x${order}`, location, from: from(index), a: skin(body, side, meet), b: onPart(body, iSign.ISign.named(end, side)), hold, arrives: shows(index), lasts: left(index), stance: UNSTATED,
            })),
            ...(seen === null ? [] : [AutoMovieMotionAttention.eyes({ id: `eyes${suffix}`, location, from: from(index), body, toward: seen, arrives: shows(index), lasts: far === null && lasts === 0 ? 0 : left(index) })]),
          ];
        }),
        // A phrase may finish with the head alone. The hands return together when its last sign leaves.
        ...(said.length === 1 ? [] : homes.map((home, order): StatementDraft =>
          AutoMovieMotionReach.bring({
            ...home, id: `returns${order}`, location, from: left(said.length - 1),
            stance: { ...home.stance, bearings: [], balanced: [] },
          }))),
        ...bent({ location, body, side, said, back: homeAt, shows, left }),
      ],
    };
  });
}

/** A hand sign with several passes: its hands by `AutoMovieMotionReach.repeat`, its fingers by `AutoMovieMotionPassage.repeat`. */
function periodicHand({
  location, body, side, suffix, roles, from, shows, left, passes, cycle, overlap, ends, lasts, near, far, placesOf, homeReturns,
}: {
  readonly location: IAutoMovieMotionStart["location"];
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly suffix: string;
  readonly roles: readonly Role[];
  readonly from: IAutoMovieInstantNamed;
  readonly shows: IAutoMovieInstantNamed;
  readonly left: IAutoMovieInstantNamed;
  readonly passes: number;
  readonly cycle: IAutoMovieStagingNumber;
  readonly overlap: IAutoMovieStagingNumber;
  readonly ends: "far" | undefined;
  readonly lasts: AutoMovieMotionWhen;
  readonly near: Pose;
  readonly far: Pose;
  readonly placesOf: (
    pose: Pose,
  ) => AutoMovieMotionGesture.IStroke["places"];
  readonly homeReturns: readonly AutoMovieMotionReach.IThrough.IPlace[];
}): readonly StatementDraft[] {
  const nearPlaces = placesOf(near);
  const farPlaces = placesOf(far);
  const fixedBends: IAutoMovieMotionBend[] = [];
  const nearBends: IAutoMovieMotionBend[] = [];
  const farBends: IAutoMovieMotionBend[] = [];
  const delayed: StatementDraft[] = [];
  for (const role of roles) {
    const hand = { body, side: sideOf(role, side) };
    const fixed = near[role]?.fingers;
    const change = far[role]?.fingers;
    if (fixed === undefined) {
      if (change !== undefined) {
        const [bend, ...more] = grip.bends(hand, change);
        if (bend !== undefined) delayed.push(AutoMovieMotionPosture.show({
          id: `${role}Shape${suffix}`, location, from: at(`strokes${suffix}/left0`),
          arrives: at(`strokes${suffix}/stroke1`), lasts: left, bends: [bend, ...more],
        }));
      }
      continue;
    }
    const first = grip.bends(hand, fixed);
    if (change === undefined) fixedBends.push(...first);
    else {
      nearBends.push(...first);
      farBends.push(...grip.bends(hand, change));
    }
  }
  const repeatPlaces = [
    ...farPlaces.map((
      { stance: _s, ...place },
    ): AutoMovieMotionReach.IRepeat.IPlace => ({ ...place, share: 0.5, sets: 1 })),
    ...nearPlaces.map((
      { stance: _s, ...place },
    ): AutoMovieMotionReach.IRepeat.IPlace => ({ ...place, share: 1, sets: null })),
  ];
  const [firstPlace, ...otherPlaces] = repeatPlaces;
  const [firstFixed, ...otherFixed] = fixedBends;
  const hasFingers = nearBends.length > 0 && farBends.length > 0;
  const cycleEnd: IAutoMovieInstantNamed = firstPlace !== undefined
    ? at(`sways${suffix}/end`)
    : hasFingers
      ? at(`fingers${suffix}/end`)
      : visitAt(shows, cycle, passes, false);
  const tail: readonly StatementDraft[] = ends === "far"
    ? [
        AutoMovieMotionGesture.gesture({
          id: `tail${suffix}`,
          location,
          from: cycleEnd,
          strokes: [
            {
              arrives: visitAt(shows, cycle, passes, true),
              lasts: lasts === 0 ? 0 : left,
              places: farPlaces,
              shakes: [],
              shape: farBends,
            },
          ],
          aims: [],
          stance: UNSTATED,
          returns: homeReturns,
        }),
      ]
    : lasts !== 0
      ? [
          AutoMovieMotionGesture.gesture({
            id: `holds${suffix}`,
            location,
            from: cycleEnd,
            strokes: [
              {
                arrives: 0,
                lasts: left,
                places: nearPlaces,
                shakes: [],
                shape: nearBends,
              },
            ],
            aims: [],
            stance: UNSTATED,
            returns: homeReturns,
          }),
        ]
      : homeReturns.map((home, order): StatementDraft =>
          AutoMovieMotionReach.bring({
            ...home,
            id: `returns${suffix}x${order}`,
            location,
            from: left,
            stance: { ...home.stance, bearings: [], balanced: [] },
          }),
        );
  return [
    AutoMovieMotionGesture.gesture({
      id: delayed.length ? `strokes${suffix}` : `enter${suffix}`, location, from,
      strokes: [
        { arrives: shows, lasts: 0, places: nearPlaces, shakes: [], shape: nearBends },
        // Name the first far visit for a shape that starts there. The cycle places the hands.
        ...(delayed.length ? [{ arrives: visitAt(shows, cycle, 0, true), lasts: 0, places: [], shakes: [], shape: [] }] : []),
      ],
      aims: [], returns: [], stance: UNSTATED,
    }),
    ...delayed,
    ...(firstFixed === undefined ? [] : [AutoMovieMotionPosture.show({
      id: `shape${suffix}`, location, from, bends: [firstFixed, ...otherFixed], arrives: shows, lasts: left,
    })]),
    ...(firstPlace === undefined ? [] : [AutoMovieMotionReach.repeat({
      id: `sways${suffix}`, location, from: shows, period: { least: cycle, most: cycle }, count: passes, touches: [], places: [firstPlace, ...otherPlaces],
    })]),
    ...(hasFingers ? [AutoMovieMotionPassage.repeat({
      id: `fingers${suffix}`, location, from: shows, period: { least: cycle, most: cycle }, count: passes, numbered: false,
      parts: [{
        id: "fingers", phase: 0, overlap, contacts: [], joints: [],
        positions: [
          { name: "far", share: 0.5, root: null, named: [], bends: farBends },
          { name: "near", share: 1, root: null, named: [], bends: nearBends },
        ],
      }],
    })] : []),
    ...tail,
  ];
}

/** A sign with the poses that it goes through. The other hand does what the leading one does, where it is one of both. */
function posed(
  { sign, both, times: timing, face }: AutoMovieMotionSign.IPhrase.ISaid,
  index: number,
): ISaid {
  const { cycle, keep, overlap, ...rest } = timing;
  const period = sharedNumber(`@Sign/cycle${index}`, cycle);
  // Child gestures are under the second Sign label. Use the enclosing sign's period.
  const times = {
    ...rest,
    cycle: sharedNumber(`@Sign/../cycle${index}`, cycle),
    keep: sharedNumber(`@Sign/keep${index}`, keep),
    overlap: sharedNumber(`@Sign/overlap${index}`, overlap),
  };
  const given: iSign.ISign<IAutoMovieStagingNumber> = typeof sign === "string" ? SIGNS[sign] : sign;
  const paired = both ?? given.both;
  // Every visit goes to the same pose, and a paired hand mirrors the values of the leading one.
  const mirrored = ({ lead, other, meets, bends: turned }: Pose, name: "near" | "far"): Pose => {
    const id = `@Sign/${name}${index}`;
    const led = lead === undefined ? undefined : handOf(`${id}.lead`, lead);
    const follows = other !== undefined ? handOf(`${id}.other`, other) : paired ? led : undefined;
    return {
      ...(led === undefined ? {} : { lead: led }),
      ...(follows === undefined ? {} : { other: follows }),
      ...(meets === undefined ? {} : {
        meets: meets.map(({ hold, clear, up, ...meet }, order) => ({
          ...meet,
          ...(clear === undefined ? {} : { clear: sharedNumber(`${id}.meet${order}.clear`, clear) }),
          ...(up === undefined ? {} : { up: sharedNumber(`${id}.meet${order}.up`, up) }),
          ...(hold === undefined ? {} : { hold: sharedDirections(`${id}.meet${order}`, hold) }),
        })),
      }),
      ...(turned === undefined ? {} : { bends: shownOnce(`${id}.bend`, turned) }),
    };
  };
  const { passes, ends } = times;
  const near: Pose = mirrored(given.near, "near");
  const visited = passes === 0 && ends === undefined ? undefined : given.far;
  const far: Pose | null = visited === undefined ? null : mirrored(visited, "far");
  const uses = (pose: Pose, role: Role): boolean =>
    pose[role] !== undefined || pose.meets?.some(({ end }) => end.startsWith(role)) === true;
  return {
    times,
    period,
    near,
    far,
    looks: given.looks,
    face: shownOnce(`@Sign/face${index}.`, (face === undefined ? given.face : face) ?? {}),
    roles: ROLES.filter((role) => uses(near, role) || (far !== null && uses(far, role))),
  };
}

/** A hand with one name for each share of its place and each bend of its digits. */
function handOf(
  id: string,
  { at: place, fingers }: iSign.ISign.IHand<IAutoMovieStagingNumber>,
): iSign.ISign.IHand<IAutoMovieStagingNumber> {
  return {
    ...(place === undefined ? {} : {
      at: {
        ...place,
        out: sharedNumber(`${id}.out`, place.out),
        up: sharedNumber(`${id}.up`, place.up),
        ahead: sharedNumber(`${id}.ahead`, place.ahead),
      },
    }),
    ...(fingers === undefined ? {} : { fingers: fingersOnce(id, fingers) }),
  };
}

/** Digits with one name for each joint, since a hand comes back to one shape. */
function fingersOnce(
  id: string,
  fingers: IFingers<IAutoMovieStagingNumber>,
): IFingers<IAutoMovieStagingNumber> {
  return Object.fromEntries(Object.entries(fingers).map((
    [digit, [base, middle, end, spread]],
  ): [string, IFingers.IDigit<IAutoMovieStagingNumber>] => {
    const once = (joint: string, value: IAutoMovieStagingNumber): IAutoMovieStagingNumber =>
      sharedNumber(`${id}.${digit}.${joint}`, value);
    const joints = [once("base", base), once("middle", middle), once("end", end)] as const;
    return [digit, spread === undefined ? joints : [...joints, once("spread", spread)]];
  }));
}

/** Bends or weights with one name for each, since several keys show them. */
function shownOnce(
  id: string,
  values: IShown<IAutoMovieStagingNumber>,
): IShown<IAutoMovieStagingNumber> {
  return Object.fromEntries(Object.entries(values).map(
    ([channel, value], order) => [channel, sharedNumber(`${id}${order}`, value)],
  ));
}

/**
 * The hands whose fingers one of both poses states alone, and the first stroke that has them. They
 * keep that shape until the sign leaves. Where no stroke follows, the stroke itself states it.
 */
function fingerRoles({ near, far, roles, times }: ISaid) {
  const kept: { role: Role; order: 0 | 1; fingers: IFingers<IAutoMovieStagingNumber> }[] = [];
  const moving: Role[] = [];
  for (const role of roles) {
    const first = near[role]?.fingers;
    const second = far?.[role]?.fingers;
    if (far !== null && first !== undefined && second === undefined)
      kept.push({ role, order: 0, fingers: first });
    else if (first === undefined && second !== undefined && times.passes !== 0)
      kept.push({ role, order: 1, fingers: second });
    else moving.push(role);
  }
  return { kept, moving };
}

type Role = "lead" | "other";
const ROLES = ["lead", "other"] as const;

/** A hand at its place, by lengths of the arm. */
function placed(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  role: Role,
  place: iSign.ISign.IPlace<IAutoMovieStagingNumber> | undefined,
): AutoMovieMotionGesture.IStroke["places"] {
  if (place === undefined) return [];
  const { from, surface, rolls = false, out, up, ahead, ...directions } = place;
  const { arm } = limbsOf(body);
  return [
    {
      end: onPart(body, iSign.ISign.named(`${role}${surface}`, side)),
      hold: rolls ? ALONG : NEARLY,
      stance: UNSTATED,
      target: grip.placeFor({
        body,
        side: sideOf(role, side),
        from: from.endsWith("Temple")
          ? besideTemple(body, iSign.ISign.named(from, side))
          : from,
        surface,
        out: arm(out),
        up: arm(up),
        ahead: arm(ahead),
        ...directions,
      }),
    },
  ];
}

/** The place of a temple with the axes of the head. Its normal looks out and its `+Z` up, so its `+X` goes ahead on the left and back on the right. */
function besideTemple(
  body: IAutoMovieMotionBody,
  site: string,
): IAutoMovieFrameReference {
  return shifted(
    onPart(body, site),
    undefined,
    HEAD_AT_TEMPLE[sideOfPart(site)],
  );
}

/** Where a site of a hand lies, as a frame that looks out of the skin: on it, beside it or off it. */
function skin(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  { on, clear, up, alike = false }: Omit<iSign.ISign.IMeet<IAutoMovieStagingNumber>, "end" | "hold">,
): IAutoMovieFrameReference {
  const site: IAutoMovieFrameReference = onPart(body, iSign.ISign.named(on, side));
  const { arm } = limbsOf(body);
  const beside: IAutoMovieFrameReference = clear === undefined && up === undefined
    ? site
    : shifted(site, {
        ...(clear === undefined ? {} : { y: arm(clear) }),
        ...(up === undefined ? {} : { z: arm(up) }),
      });
  return alike ? facing(beside) : beside;
}

function sideOf(role: Role, side: AutoMovieBodySide): AutoMovieBodySide {
  return role === "lead" ? side : otherOf(side);
}

/** The joints and the face through all signs and back to rest. */
function bent(
  { location, body, side, said, back, shows, left }: IBent,
): readonly StatementDraft[] {
  // A bend or a weight is an offset from rest, so a channel is at 0 in signs that do not name it.
  // A far pose keeps the near bends it does not change, and an unchanged channel stays out of the cycle.
  if (!said.some(({ near, far, face }) => near.bends || far?.bends || Object.keys(face).length)) return [];
  const moving = new Set<string>();
  const all = new Set<string>();
  const signs = said.map(({ times, face, near, far }) => {
    const first = bends(near.bends ?? {}, side);
    const changes = bends(far?.bends ?? {}, side);
    const start = { ...face, ...first };
    const finish = far?.bends === undefined ? start : { ...start, ...changes };
    const varies = Object.keys(changes);
    for (const name in finish) if (Object.hasOwn(finish, name)) all.add(name);
    for (const name of varies) moving.add(name);
    const fades = times.passes > 0 && times.keep !== 1 && far !== null && (near.bends !== undefined || far.bends !== undefined);
    if (fades) for (const name in first) if (Object.hasOwn(first, name)) moving.add(name);
    // A stand-alone oscillation is a pair of postures to reach. A phrase keys its visits.
    const repeated = said.length === 1 && times.passes > 1 && times.ends === undefined && !fades && varies.length > 0;
    return { times, start, finish, varies, fades, repeated };
  });
  if (!all.size) return [];
  const cycles = signs.some(({ repeated }) => repeated);
  const held = [...all].filter((name) => !moving.has(name));
  const changing = [...moving];
  const pick = (pose: ISignValues, names: readonly string[]): ISignValues =>
    Object.fromEntries(names.map((name) => [name, pose[name] ?? 0]));
  const key = (
    when: AutoMovieMotionWhen,
    pose: ISignValues,
    names: readonly string[],
  ): AutoMovieMotionPosture.IPlay.IKey => ({ when, values: valuesOf(body, pick(pose, names)) });
  const id = bodyOf.id(body);
  const way: StatementDraft[] = [];
  if (held.length) way.push(AutoMovieMotionPosture.play({
    id: "shows", location, from: at("begin"), body: id, pace: { type: "keyed" },
    keys: [
      key(0, {}, held),
      ...signs.flatMap(({ start, times }, index) => {
        const entry = key(shows(index), start, held);
        return times.lasts === 0 && said[index]!.far === null
          ? [entry]
          : [entry, { when: left(index), values: entry.values }];
      }),
      ...(back === null ? [] : [key(back, {}, held)]),
    ],
  }));
  if (!changing.length) return way;
  const goals = (pose: ISignValues, names: readonly string[]): readonly IAutoMovieMotionBend[] =>
    valuesOf(body, pick(pose, names)).map(({ of, axis, value }) => ({
      coordinate: { body: id, of, ...(axis === undefined ? {} : { axis }) },
      value,
    }));
  let from = at("begin");
  let keys: [AutoMovieMotionPosture.IPlay.IKey, ...AutoMovieMotionPosture.IPlay.IKey[]] = [key(0, {}, changing)];
  const play = (name: string) => {
    way.push(AutoMovieMotionPosture.play({
      id: name, location, from, body: id, pace: { type: "keyed" }, keys,
    }));
  };
  for (const [index, { start, finish, times, varies, repeated, fades }] of signs.entries()) {
    const { passes, ends, cycle, overlap, keep, lasts } = times;
    const arrival = key(shows(index), start, changing);
    keys.push(arrival);
    if (repeated) {
      play("bendsEnter");
      way.push(AutoMovieMotionPassage.repeat({
        id: "bends", location, from: shows(index), period: { least: cycle, most: cycle }, count: passes, numbered: false,
        parts: [{
          id: "bends", phase: 0, overlap, contacts: [], joints: [],
          positions: [
            { name: "far", share: 0.5, root: null, named: [], bends: goals(finish, varies) },
            { name: "near", share: 1, root: null, named: [], bends: goals(start, varies) },
          ],
        }],
      }));
      from = at("bends/end");
      keys = [{ when: 0, values: arrival.values }];
    } else if (fades || varies.length > 0) {
      // Both halves after a return use that pass's power of the authored share.
      const visit = (pose: ISignValues, pass: number, far: boolean) => {
        const when = visitAt(shows(index), cycle, pass, far);
        if (!fades || pass === 0) return key(when, pose, changing);
        // A bend is a sum here. The weights of the face are plain or named and do not fade.
        const by = [{ terms: [{ value: keep }], power: pass }];
        return key(when, Object.fromEntries(Object.entries(pose).map(([name, value]) =>
          [name, typeof value === "object" && value.type === "sum" ? { ...value, by } : value])), changing);
      };
      if (passes > 0) {
        keys.push(visit(finish, 0, true));
        for (let pass = 1; pass <= passes; ++pass) {
          keys.push(visit(start, pass, false));
          if (pass < passes) keys.push(visit(finish, pass, true));
        }
      }
      if (ends === "far") keys.push(visit(finish, passes, true));
    }
    if (lasts !== 0 || (!repeated && !fades && !varies.length && said[index]!.far !== null))
      keys.push({ when: left(index), values: keys.at(-1)!.values });
  }
  if (back !== null) keys.push(key(back, {}, changing));
  if (keys.length > 1) play(cycles ? "bendsExit" : held.length ? "changes" : "shows");
  return way;
}

interface IBent extends Pick<IAutoMovieMotionStart, "location"> {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly said: readonly ISaid[];
  readonly back: IAutoMovieInstantReference | null;
  readonly shows: (index: number) => IAutoMovieInstantNamed;
  readonly left: (index: number) => IAutoMovieInstantNamed;
}

type ISignValues = IShown<IAutoMovieStagingNumber>;

/** Bends for the side that leads. What the trunk and the head turn or lean is mirrored for a right one. */
function bends(
  shows: IShown<IAutoMovieStagingNumber>,
  side: AutoMovieBodySide,
): Readonly<Record<string, IAutoMovieNumberSum<IAutoMovieStagingNumber>>> {
  return Object.fromEntries(
    Object.entries(shows).map(([key, degrees]) => {
      const sided: boolean = /^(lead|other)[A-Z]/.test(key) || !/\.(twist|abduction)$/.test(key);
      return [
        iSign.ISign.named(key, side),
        sum({ value: degrees, factor: sided ? [] : [outOf(side)] }),
      ];
    }),
  );
}

/** The far pose falls halfway between successive returns to the shown pose. */
function visitAt(
  shown: IAutoMovieInstantNamed,
  cycle: IAutoMovieStagingNumber,
  pass: number,
  far: boolean,
): IAutoMovieInstantNamed {
  return {
    ...shown,
    offset: sum({ value: cycle, factor: pass }, ...(far ? [{ value: cycle, factor: 0.5 }] : [])),
  };
}

/** The axes of the head in those of a temple. */
const HEAD_AT_TEMPLE = {
  left: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
  right: { x: 0.5, y: -0.5, z: -0.5, w: 0.5 },
} as const;

/** The hand that points. */
const POINTED = {
  index: "one",
  palm: "five",
  gun: "gun",
  thumb: "thumbUp",
} as const;

/** The palms that show a size face each other, with the fingers ahead and slightly up. */
const BESIDE = { fingers: { x: 0, y: 0.25, z: 1 }, palm: { x: -1, y: 0, z: 0 } } as const;

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };

/** A tip points that way and may turn about itself. */
const ALONG: IAutoMovieDirections = { turnX: TEN, turnZ: TEN };

/** A tip on a tip may turn every way. */
const TURNED: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
