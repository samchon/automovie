import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IShown } from "../../../internal/expression/IShown";
import type { IWorn } from "../../../internal/expression/IWorn";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { grip } from "../../../internal/handling/grip";
import { ISign as Sign } from "../../../internal/sign/ISign";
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
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import type { IFingers } from "../../../internal/whole-body/IFingers";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { sideOfPart } from "../../../internal/whole-body/sideOfPart";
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

/**
 * The usual signs by their names, for every body with the arms and the head of a person.
 *
 * Strokes that an author places are `AutoMovieMotionGesture`, and the feet stand by
 * `AutoMovieMotionStance.still`, a walk or a seat beside the sign.
 */
export namespace AutoMovieMotionSign {
  /** A sign as data. */
  export type ISign = Sign;
  export namespace ISign {
    export type ITimes = Sign.ITimes;
    export type IPose = Sign.IPose;
    export type IHand = Sign.IHand;
    export type IPlace = Sign.IPlace;
    export type IMeet = Sign.IMeet;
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
    readonly cycle: number;
    readonly keep: number;
    readonly lasts: AutoMovieMotionWhen;
    /** Seconds to return, a shared arrival moment, or `null` to stay. */
    readonly back: number | IAutoMovieInstantReference | null;
  }

  /** Who gives which sign, and when. */
  export interface IGive extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Its name, or a sign of the author's own. */
    readonly sign: Name | ISign;

    /** The hand that leads, or the side to which the head goes first. Where both hands do the same, either one says it. */
    readonly side: AutoMovieBodySide;

    /** Whether the other hand does the same. As the sign has it when absent. */
    readonly both?: boolean;

    /** Complete authored times of the sign. */
    readonly times: IResolvedTimes;

    /** Weights of the face that replace those of the sign. `null`, further statements or nobody say them. */
    readonly face?: IShown | null;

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
  export function give(
    { sign, both, times, face, ...given }: IGive,
  ): IAutoMovieStagingGroup {
    return shown({
      ...given,
      names: { shown: () => "shown", leaves: () => "leaves" },
      signs: [
        {
          sign,
          ...(both === undefined ? {} : { both }),
          times,
          ...(face === undefined ? {} : { face }),
        },
      ],
    });
  }

  /** Signs that follow each other. */
  export interface IPhrase extends Omit<
    IGive,
    "sign" | "both" | "times" | "face"
  > {
    /**
     * The signs in order, each with what it has of its own. A hand goes from one to the next, and
     * home at the end of the last one, in the time that this one goes back.
     *
     * @minItems 1
     */
    readonly signs: readonly [IPhrase.ISaid, ...IPhrase.ISaid[]];
  }
  export namespace IPhrase {
    /** One sign of a phrase. */
    export type ISaid = Pick<IGive, "sign" | "both" | "times" | "face">;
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

    /** Seconds in which the hand goes back, or `null` to stay. */
    readonly back: number | null;

    /** Angular tolerance in degrees for the pointing aim. */
    readonly within: { readonly aim: number };

    /** When the hand was where it goes back to. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  } & (
    | {
        readonly with: "palm";
        /** World-aligned offset and angular tolerance in degrees for turning the open palm upright. */
        readonly palmUp: { readonly shift: IAutoMovieVector3; readonly within: number };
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
        { frame: onPart(body, `${side}${palm ? "Palm" : by === "thumb" ? "ThumbTip" : "IndexTip"}`), axis: palm ? AHEAD : UP, toward, within: within.aim, arrives },
        // An open palm is turned up, as far as the arm allows.
        ...(palm ? [{ frame: onPart(body, `${side}Palm`), axis: UP, toward: shifted({ type: "aligned", place: onPart(body, `${side}Palm`), attitude: { type: "world" } }, palmUp?.shift), within: palmUp?.within, arrives }] : []),
      ],
      returns: back === null ? [] : [grip.home({ body, side, stood: stood ?? start.from, arrives: back })],
    });
  }

  /** A length between both palms. */
  export interface ISize extends Omit<
    IPoint,
    "toward" | "side" | "with" | "within" | "palmUp"
  > {
    /** Metres between the palms, true to what is meant. */
    readonly metres: number;

    /** Second length and transition time when the shown size changes. */
    readonly to?: { readonly metres: number; readonly arrives: AutoMovieMotionWhen };

    /** The hands: flat beside a length, or cupped round a ball. */
    readonly fingers: grip.Shape;

    /** Where the palms are held before the chest, in arm shares. */
    readonly place: { readonly up: number; readonly ahead: number };
  }

  /**
   * Show between both palms how large something is, true to scale.
   *
   * @returns The act with the moments `begin`, `stroke0`, `left0` and `end`, and `stroke1` and `left1` where the size changes.
   */
  export function size(
    { body, metres, to, fingers, place, arrives, lasts: stays, back, stood, ...start }: ISize,
  ): IAutoMovieStagingGroup {
    const { arm } = limbsOf(body);
    const apart = (
      width: number,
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
          out: sum({ value: width, factor: 0.5 }),
          up: arm(place.up),
          ahead: arm(place.ahead),
          fingers: { x: 0, y: 0.25, z: 1 },
          palm: { x: -1, y: 0, z: 0 },
        }),
      })),
    });
    return AutoMovieMotionGesture.gesture({
      ...start,
      aims: [],
      stance: UNSTATED,
      strokes: to === undefined
        ? [apart(metres, arrives, stays)]
        : [apart(metres, arrives, 0), apart(to.metres, to.arrives, stays)],
      returns: back === null
        ? []
        : SIDES.map((side) =>
            grip.home({ body, side, stood: stood ?? start.from, arrives: back }),
          ),
    });
  }
}

/** Signs in turn, whose moments have names of their own. */
interface IShow extends AutoMovieMotionSign.IPhrase {
  readonly names: { readonly shown: (index: number) => string; readonly leaves: (
    index: number,
  ) => string
  };
}

/** One sign and the distinct poses it visits. */
interface ISaid {
  readonly times: AutoMovieMotionSign.IResolvedTimes;
  readonly near: Sign.IPose;
  readonly far: Sign.IPose | null;
  readonly poses: readonly [Sign.IPose, ...Sign.IPose[]];

  readonly face: IShown;
  readonly looks: string | undefined;
}

function shown(props: IShow): IAutoMovieStagingGroup {
  const { location } = props;
  return act(props, (
    { body, signs, names, side, toward, stood = at("begin") },
  ) => {
    const said: readonly ISaid[] = signs.map(posed);
    const back = said.at(-1)!.times.back ?? null;
    const from = (index: number): IAutoMovieInstantNamed => at(index === 0 ? "begin" : names.leaves(index - 1));
    const shows = (index: number): IAutoMovieInstantNamed => at(names.shown(index));
    const left = (index: number): IAutoMovieInstantNamed => at(names.leaves(index));
    /** The moment at which a sign has gone there and back as often as it does. */
    const rode = (
      { times: { passes, cycle, ends }, far }: ISaid,
      index: number,
    ): IAutoMovieInstantNamed =>
      far === null ? shows(index) : at(names.shown(index), sum({ value: cycle, factor: passes }, ...(ends === undefined ? [] : [{ value: cycle, factor: 0.5 }])));
    const used = (poses: readonly Sign.IPose[]): readonly Role[] => ROLES.filter((
      role,
    ) => poses.some((
      pose,
    ) => pose[role] !== undefined || pose.meets?.some((
      { end },
    ) => end.startsWith(role))));
    const hands: readonly Role[] = used(said.flatMap(({ poses }) => poses));
    const homes = back === null ? [] : hands.map((role) => grip.home({ body, side: sideOf(role, side), stood, arrives: back }));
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
          const { times: { passes, cycle, ends, lasts }, near, far, poses, looks } = one;
          // What stands for a while is a touch, and what only passes is a place.
          const touches: boolean = poses.length === 1 && lasts !== 0;
          const roles: readonly Role[] = used(poses);
          const suffix: string = said.length === 1 ? "" : String(index);
          const seen: IAutoMovieFrameReference | null = toward ?? (looks === undefined ? null : onPart(body, Sign.named(looks, side)));
          const homeReturns = said.length === 1 ? homes : [];
          const placesOf = (
            pose: Sign.IPose,
          ): AutoMovieMotionGesture.IStroke["places"] => [
            ...roles.flatMap((role) => placed(body, side, role, pose[role]?.at)),
            ...(touches ? [] : (pose.meets ?? []).map((
              { end, hold = TURNED, ...meet },
            ) => ({ end: onPart(body, Sign.named(end, side)), target: facing(skin(body, side, meet)), hold, stance: UNSTATED }))),
          ];
          const cyclic: boolean = roles.length > 0 && far !== null && passes > 1
            && !roles.some((role) => near[role]?.fingers === undefined && far[role]?.fingers !== undefined);
          const motion: readonly StatementDraft[] = roles.length === 0 ? [] : cyclic
            ? periodicHand({ location, body, side, suffix, roles, from: from(index), shows: shows(index), left: left(index), passes, cycle, ends, lasts, near, far: far!, placesOf, homeReturns })
            : (() => {
              const strokes = strokesOf(one);
              const kept = keptShapes(one, roles, strokes.length);
              const varies: readonly Role[] = roles.filter((role) => !kept.some((
                shape,
              ) => shape.role === role));
              const [first, ...others] = strokes.map((
                pose,
                order,
              ): AutoMovieMotionGesture.IStroke => ({
                arrives: order === 0 ? shows(index) : oneWay(cycle), lasts: order < strokes.length - 1 || lasts === 0 ? 0 : left(index), shakes: [],
                places: placesOf(pose),
                shape: varies.flatMap((role) => grip.bends({ body, side: sideOf(role, side) }, pose[role]?.fingers ?? {})),
              }));
              return [
                AutoMovieMotionGesture.gesture({
                  id: `strokes${suffix}`, location, from: from(index), strokes: [first!, ...others], aims: [], stance: UNSTATED, returns: homeReturns,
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
            ...(touches ? (poses[0].meets ?? []) : []).map((
              { end, hold = TURNED, ...meet },
              order,
            ): StatementDraft => AutoMovieMotionContact.rest({
              id: `meets${suffix}x${order}`, location, from: from(index), a: skin(body, side, meet), b: onPart(body, Sign.named(end, side)), hold, arrives: shows(index), lasts: left(index), stance: UNSTATED,
            })),
            ...(seen === null ? [] : [AutoMovieMotionAttention.eyes({ id: `eyes${suffix}`, location, from: from(index), body, toward: seen, arrives: shows(index), lasts: poses.length === 1 && lasts === 0 ? 0 : left(index) })]),
          ];
        }),
        // A phrase may finish with the head alone. The hands return together when its last sign leaves.
        ...(said.length === 1 ? [] : homes.map((home, order): StatementDraft =>
          AutoMovieMotionReach.bring({
            ...home, id: `returns${order}`, location, from: left(said.length - 1),
            stance: { ...home.stance, bearings: [], balanced: [] },
          }))),
        ...bent({ location, body, side, said, back, shows, left }),
      ],
    };
  });
}

/** Lower a repeated periodic hand sign (`passes > 1`) into `AutoMovieMotionReach.repeat` and `AutoMovieMotionPassage.repeat` cycles (preserving verified goals). */
function periodicHand({
  location, body, side, suffix, roles, from, shows, left, passes, cycle, ends, lasts, near, far, placesOf, homeReturns,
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
  readonly cycle: number;
  readonly ends: "far" | undefined;
  readonly lasts: AutoMovieMotionWhen;
  readonly near: Sign.IPose;
  readonly far: Sign.IPose;
  readonly placesOf: (
    pose: Sign.IPose,
  ) => AutoMovieMotionGesture.IStroke["places"];
  readonly homeReturns: readonly AutoMovieMotionReach.IThrough.IPlace[];
}): readonly StatementDraft[] {
  const nearPlaces = placesOf(near);
  const farPlaces = placesOf(far);
  const nearBends: IAutoMovieMotionBend[] = [];
  const farBends: IAutoMovieMotionBend[] = [];
  let fingersVary = false;
  for (const role of roles) {
    const hand = { body, side: sideOf(role, side) };
    const fixed = near[role]?.fingers;
    const change = far[role]?.fingers;
    const first = fixed === undefined ? [] : grip.bends(hand, fixed);
    if (change !== undefined) {
      if (!fingersVary) farBends.push(...nearBends);
      farBends.push(...grip.bends(hand, change));
      fingersVary = true;
    } else if (fingersVary) farBends.push(...first);
    nearBends.push(...first);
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
  const [firstNearBend, ...otherNearBends] = nearBends;
  const hasFingers: boolean = fingersVary &&
    nearBends.length > 0 &&
    farBends.length > 0;
  const cycleEnd: IAutoMovieInstantNamed = firstPlace !== undefined
    ? at(`sways${suffix}/end`)
    : hasFingers
      ? at(`fingers${suffix}/end`)
      : { ...shows, offset: sum({ value: cycle, factor: passes }) };
  const tail: readonly StatementDraft[] = ends === "far"
    ? [
        AutoMovieMotionGesture.gesture({
          id: `tail${suffix}`,
          location,
          from: cycleEnd,
          strokes: [
            {
              arrives: oneWay(cycle),
              lasts: lasts === 0 ? 0 : left,
              places: farPlaces,
              shakes: [],
              shape: fingersVary ? farBends : [],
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
                shape: fingersVary ? nearBends : [],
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
      id: `enter${suffix}`, location, from,
      strokes: [{ arrives: shows, lasts: 0, places: nearPlaces, shakes: [], shape: fingersVary ? nearBends : [] }],
      aims: [], returns: [], stance: UNSTATED,
    }),
    ...(!fingersVary && firstNearBend !== undefined ? [AutoMovieMotionPosture.show({
      id: `shape${suffix}`, location, from, bends: [firstNearBend, ...otherNearBends], arrives: shows, lasts: left,
    })] : []),
    ...(firstPlace === undefined ? [] : [AutoMovieMotionReach.repeat({
      id: `sways${suffix}`, location, from: shows, period: { least: cycle, most: cycle }, count: passes, touches: [], places: [firstPlace, ...otherPlaces],
    })]),
    ...(hasFingers ? [AutoMovieMotionPassage.repeat({
      id: `fingers${suffix}`, location, from: shows, period: { least: cycle, most: cycle }, count: passes,
      parts: [{
        id: "fingers", phase: 0, contacts: [], joints: [],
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
  { sign, both, times, face }: AutoMovieMotionSign.IPhrase.ISaid,
): ISaid {
  const given: Sign = typeof sign === "string" ? SIGNS[sign] : sign;
  const mirrored = (pose: Sign.IPose): Sign.IPose => ((both ?? given.both) && pose.lead !== undefined && pose.other === undefined
    ? { ...pose, other: pose.lead }
    : pose);
  const { passes, ends } = times;
  const near: Sign.IPose = mirrored(given.near);
  const visited = passes === 0 && ends === undefined ? undefined : given.far;
  const far: Sign.IPose | null = visited === undefined ? null : mirrored(visited);
  const over: Sign.IPose | null = far === null
    ? null
    : { ...far, bends: { ...near.bends, ...far.bends } };
  return {
    times,
    near,
    far,
    looks: given.looks,
    face: face === undefined ? (given.face ?? {}) : (face ?? {}),
    poses: over === null ? [near] : [near, over],
  };
}

/** Only an explicit sequence of strokes needs a position for every visit. */
function strokesOf({ poses: [near, over], times: { passes, ends } }: ISaid): readonly Sign.IPose[] {
  if (over === undefined) return [near];
  return [near, ...Array.from({ length: passes }, () => [over, near]).flat(), ...(ends === "far" ? [over] : [])];
}

/**
 * The hands whose fingers one of both poses states alone, and the first stroke that has them. They
 * keep that shape until the sign leaves. Where no stroke follows, the stroke itself states it.
 */
function keptShapes(
  { near, far }: ISaid,
  roles: readonly Role[],
  count: number,
): readonly { readonly role: Role; readonly order: number; readonly fingers: IFingers }[] {
  return roles.flatMap((role) => {
    const [first, second] = [near[role]?.fingers, far?.[role]?.fingers];
    const alone = second === undefined
      ? { order: 0, fingers: first }
      : { order: 1, fingers: first === undefined ? second : undefined };
    return alone.fingers === undefined || alone.order >= count - 1
      ? []
      : [{ role, order: alone.order, fingers: alone.fingers }];
  });
}

type Role = "lead" | "other";
const ROLES = ["lead", "other"] as const;

/** A hand at its place, by lengths of the arm. */
function placed(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  role: Role,
  place: Sign.IPlace | undefined,
): AutoMovieMotionGesture.IStroke["places"] {
  if (place === undefined) return [];
  const { from = "chest", surface = "Palm", rolls = false, out, up, ahead, ...directions } = place;
  const { arm } = limbsOf(body);
  return [
    {
      end: onPart(body, Sign.named(`${role}${surface}`, side)),
      hold: rolls ? ALONG : NEARLY,
      stance: UNSTATED,
      target: grip.placeFor({
        body,
        side: sideOf(role, side),
        from: from.endsWith("Temple")
          ? besideTemple(body, Sign.named(from, side))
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
  { on, clear, up, alike = false }: Omit<Sign.IMeet, "end" | "hold">,
): IAutoMovieFrameReference {
  const site: IAutoMovieFrameReference = onPart(body, Sign.named(on, side));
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
  const shownAt = ({ face }: ISaid, pose: Sign.IPose, kept: readonly IAutoMovieNumberSum.IGroup[]): IWorn => ({
    ...face,
    ...bends(pose.bends ?? {}, side, kept),
  });
  const none: IShown = still(
    Object.assign({}, ...said.flatMap((one) => one.poses.map((pose) => shownAt(one, pose, [])))) as IWorn,
  );
  if (Object.keys(none).length === 0) return [];
  const only = said.length === 1 ? said[0]! : null;
  if (
    only !== null &&
    only.far !== null &&
    only.times.passes > 1 &&
    only.times.keep === 1 &&
    only.times.ends === undefined
  ) {
    const [nearShown, farShown]: readonly [IShown, IShown] = [
      only.near.bends ?? {},
      only.far.bends ?? {},
    ];
    const nearBends: IWorn = bends(nearShown, side, []);
    const farBends: IWorn = bends({ ...nearShown, ...farShown }, side, []);
    // What the far pose states goes there and back. What only the near one states stays.
    const oscKeys: readonly string[] = Object.keys(farShown).map((key) => Sign.named(key, side));
    if (oscKeys.length > 0) {
      const pick = (source: IWorn, keys: readonly string[]): IWorn => Object.fromEntries(
        keys.map((key) => [key, source[key] ?? 0]),
      );
      const steadyKeys: readonly string[] = Object.keys(none).filter(
        (key) => !oscKeys.includes(key),
      );
      const steadyNear: IWorn = pick(
        { ...only.face, ...nearBends },
        steadyKeys,
      );
      const steadyNone: IWorn = pick(none, steadyKeys);
      const oscNear: IWorn = pick(nearBends, oscKeys);
      const oscFar: IWorn = pick(farBends, oscKeys);
      const oscNone: IWorn = pick(none, oscKeys);
      const cycleEnd: IAutoMovieInstantNamed = {
        ...shows(0),
        offset: sum({ value: only.times.cycle, factor: only.times.passes }),
      };
      const key = (
        when: AutoMovieMotionPosture.IPlay.IKey["when"],
        values: IWorn,
      ): AutoMovieMotionPosture.IPlay.IKey => ({
        when,
        values: valuesOf(body, values),
      });
      const goalsOf = (values: IWorn): readonly IAutoMovieMotionBend[] => valuesOf(body, values).map(
        ({ of, axis, value }): IAutoMovieMotionBend => ({
          coordinate: {
            body: bodyOf.id(body),
            of,
            ...(axis === undefined ? {} : { axis }),
          },
          value,
        }),
      );
      return [
        AutoMovieMotionPosture.play({
          id: "bendsEnter", location, from: at("begin"), body: bodyOf.id(body), pace: { type: "keyed" },
          keys: [key(0, oscNone), key(shows(0), oscNear)],
        }),
        AutoMovieMotionPassage.repeat({
          id: "bends", location, from: shows(0), period: { least: only.times.cycle, most: only.times.cycle }, count: only.times.passes,
          parts: [{
            id: "bends", phase: 0, contacts: [], joints: [],
            positions: [
              { name: "far", share: 0.5, root: null, named: [], bends: goalsOf(oscFar) },
              { name: "near", share: 1, root: null, named: [], bends: goalsOf(oscNear) },
            ],
          }],
        }),
        ...(only.times.lasts === 0 && back === null ? [] : [AutoMovieMotionPosture.play({
          id: "bendsExit", location, from: cycleEnd, body: bodyOf.id(body), pace: { type: "keyed" },
          keys: [
            key(0, oscNear),
            ...(only.times.lasts === 0 ? [] : [key(left(0), oscNear)]),
            ...(back === null ? [] : [key(back, oscNone)]),
          ],
        })]),
        ...(steadyKeys.length === 0 ? [] : [AutoMovieMotionPosture.play({
          id: "shows", location, from: at("begin"), body: bodyOf.id(body), pace: { type: "keyed" },
          keys: [
            key(0, steadyNone),
            key(shows(0), steadyNear),
            key(left(0), steadyNear),
            ...(back === null ? [] : [key(back, steadyNone)]),
          ],
        })]),
      ];
    }
  }
  const key = (
    when: AutoMovieMotionPosture.IPlay.IKey["when"],
    values: IWorn,
  ): AutoMovieMotionPosture.IPlay.IKey => ({
    when,
    values: valuesOf(body, { ...none, ...values }),
  });
  return [AutoMovieMotionPosture.play({
    id: "shows", location, from: at("begin"), body: bodyOf.id(body), pace: { type: "keyed" },
    keys: [
      key(0, none),
      ...said.flatMap((one, index) => {
        const { keep, cycle, lasts } = one.times;
        let returns = 0;
        let kept: readonly IAutoMovieNumberSum.IGroup[] = [];
        const visits = strokesOf(one).map((pose, order) => {
          if (order > 0 && pose === one.near) {
            ++returns;
            kept = [{ terms: [{ value: keep }], power: returns }];
          }
          return shownAt(one, pose, kept);
        });
        return [
          ...visits.map((values, order) => key(order === 0 ? shows(index) : oneWay(cycle), values)),
          ...(lasts === 0 ? [] : [key(left(index), visits.at(-1)!)]),
        ];
      }),
      ...(back === null ? [] : [key(back, none)]),
    ],
  })];
}

interface IBent extends Pick<IAutoMovieMotionStart, "location"> {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly said: readonly ISaid[];
  readonly back: AutoMovieMotionSign.IResolvedTimes["back"];
  readonly shows: (index: number) => IAutoMovieInstantNamed;
  readonly left: (index: number) => IAutoMovieInstantNamed;
}

/** Bends for the side that leads. What the trunk and the head turn or lean is mirrored for a right one. */
function bends(
  shows: IShown,
  side: AutoMovieBodySide,
  kept: readonly IAutoMovieNumberSum.IGroup[],
): IWorn {
  return Object.fromEntries(
    Object.entries(shows).map(([key, degrees]) => {
      const sided: boolean = /^(lead|other)[A-Z]/.test(key) || !/\.(twist|abduction)$/.test(key);
      return [
        Sign.named(key, side),
        {
          ...sum({ value: degrees, factor: sided ? [] : [outOf(side)] }),
          ...(kept.length === 0 ? {} : { by: kept }),
        },
      ];
    }),
  );
}

/** The time from one pose to the other, half of the way there and back. */
function oneWay(cycle: number): IAutoMovieNumberSum {
  return sum({ value: cycle, factor: 0.5 });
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

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };

/** A tip points that way and may turn about itself. */
const ALONG: IAutoMovieDirections = { turnX: TEN, turnZ: TEN };

/** A tip on a tip may turn every way. */
const TURNED: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
