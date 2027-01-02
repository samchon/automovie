import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingAttitude,
  IAutoMovieStagingCourseSurface,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInterval,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPace,
  IAutoMovieStagingRelationEdge,
  IAutoMovieStagingScalar,
  IAutoMovieStagingTolerance,
} from "@automovie/interface";

import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { approached } from "../../internal/statement/approached";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { facing } from "../../internal/statement/facing";
import { follows } from "../../internal/statement/follows";
import { joined } from "../../internal/statement/joined";
import { labelled } from "../../internal/statement/labelled";
import { led } from "../../internal/statement/led";
import { placed } from "../../internal/statement/placed";
import { sharedDirections } from "../../internal/statement/sharedDirections";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { sharedScalar } from "../../internal/statement/sharedScalar";
import { stated } from "../../internal/statement/stated";
import { stood } from "../../internal/statement/stood";
import { supported } from "../../internal/statement/supported";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPose } from "../act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";
import type { IAutoMovieMotionWay } from "../act/IAutoMovieMotionWay";

const CONTACT = labelled("Contact");
const { act, at, borne, lasts, leading, meets } = CONTACT;

/**
 * Two frames that meet and stay together: a grip, a touch, a support, a bond.
 *
 * Neither side is named by a part of a body, so the same function serves a hand on a
 * cup, a mouth on a rope, a hoof on the ground and a hook in an eye.
 */
export namespace AutoMovieMotionContact {
  /** When two frames meet, how long they stay, and where the body stands then. */
  export interface IHold extends IAutoMovieMotionStart, IAutoMovieMotionJoin {
    /** When they meet, counted from the begin. Absent, they have met already. */
    readonly arrives?: AutoMovieMotionWhen;

    /** How long they stay together after that. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** How the body stands when they meet. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Bring two frames together and keep them so.
   *
   * It leaves open which of both gives way, unless `lead` says it, and every joint that
   * the stance does not name.
   *
   * @returns The act with the moments `begin`, `contact` and `end`. An act that stays to
   *   the end of the staging has no `end`.
   */
  export function hold(props: IHold): IAutoMovieStagingGroup {
    return act(props, ({ arrives, lasts: stays, stance, a, b, ...join }) => {
      const { moments, end } = meets("contact", arrives, stays);
      const begin: IAutoMovieStagingRelationEdge | undefined = arrives === undefined
        ? join.begin
        : approached(join.begin, at("begin"));
      return {
        moments,
        lasting: borne(stance, end),
        way: [
          joined("holds", during(at("contact"), end), a, b, { ...join, begin }),
          ...stood(leading("contact", arrives, end), at("contact"), stance),
        ],
      };
    });
  }

  /**
   * Lay one site on another one and keep it there.
   *
   * It is {@link hold} for two sites whose outward normals oppose each other.
   *
   * @returns The act with the moments `begin`, `contact` and `end`.
   */
  export function rest(props: IHold): IAutoMovieStagingGroup {
    return hold({ ...props, b: facing(props.b) });
  }

  /** The ends that bear one or more bodies for a time. */
  export interface IBear extends IAutoMovieMotionStart {
    /**
     * Each site `b` that bears on a site `a`. Both sites face each other.
     *
     * @minItems 1
     */
    readonly ends: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** When they bear, counted from the begin. Absent, they do so already. */
    readonly arrives?: AutoMovieMotionWhen;

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** Optional legacy field retained for source compatibility; animation ignores balance and weight. */
    readonly balanced?: readonly string[];

    /** Root, further frames, joints and wishes at the moment `contact`. */
    readonly pose: IAutoMovieMotionPose;
  }

  /**
   * Stand, sit, lie, kneel, lean, perch or hang on stated places.
   *
   * To change from one posture to another, let the next act begin before this one ends.
   *
   * @returns The act with the moments `begin`, `contact` and `end`.
   */
  export function bear(props: IBear): IAutoMovieStagingGroup {
    return act(props, (given) => supported(CONTACT, "bears", given.ends, given));
  }

  /** A thing that goes from one holder to the next. */
  export interface IHandOver extends IAutoMovieMotionStart {
    /** The holder that gives it. `null`, a statement of the author already holds it, at least until `parts`. */
    readonly giver: IAutoMovieMotionJoin | null;

    /** The holder that takes it. */
    readonly receiver: IAutoMovieMotionJoin;

    /** When the receiver has it, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long both hold it. Seconds hold exactly, and 0 lets both change at one moment. */
    readonly overlap: AutoMovieMotionWhen;

    /** How long the receiver holds it after the giver has let go. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** Where a frame of the thing is when the receiver takes it. `null`, nobody states it. */
    readonly place: {
      readonly frame: IAutoMovieFrameReference;
      readonly target: IAutoMovieFrameReference;
      /** Directions of `frame` in `target`. Turns are open where absent. */
      readonly hold?: IAutoMovieDirections;
      /** Greatest error of that place. Absent, that of the staging. */
      readonly tolerance?: IAutoMovieStagingTolerance;
    } | null;

    /** How the receiver stands then. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Pass a thing from one holder to another one, without a gap between them.
   *
   * Two ends of one body, two bodies, or a body and a place such as a table may be the
   * holders. When the act is called off, both let go.
   *
   * @returns The act with the moments `begin`, `contact`, `parts` and `end`.
   */
  export function handOver(props: IHandOver): IAutoMovieStagingGroup {
    return act(
      props,
      ({ giver, receiver, arrives, overlap, lasts: stays, place, stance }) => {
        const { moments, end } = lasts("parts", stays);
        return {
          moments: [
            comes("contact", at("begin"), arrives),
            follows("parts", at("contact"), overlap),
            ...moments,
          ],
          lasting: borne(stance, end),
          way: [
            ...(giver === null ? [] : [joined("given", during(at("begin"), at("parts")), giver.a, giver.b, giver)]),
            joined(
              "taken",
              during(at("contact"), end),
              receiver.a,
              receiver.b,
              { ...receiver, begin: approached(receiver.begin, at("begin")) },
            ),
            ...(place === null ? [] : [{ ...placed("place", at("contact"), place.frame, place.target, place.hold, place.tolerance), approach: { from: at("begin") } }]),
            ...stood(leading("contact", arrives, end), at("contact"), stance),
          ],
        };
      },
    );
  }

  /** A contact that wanders along a surface. */
  export interface ISlide extends Omit<IHold, "hold" | "lasts"> {
    /** What stays, in the axes of `a`. The directions along which it slides are open. */
    readonly hold: IAutoMovieDirections;

    /** The way of `b` in the axes of `a`. */
    readonly way: IAutoMovieMotionWay;

    /** How long the way takes. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /**
   * Draw one frame along another one while both keep touching.
   *
   * A palm along a rail or a wall, a bow over a string, hands that shape clay and a foot that
   * slips are this act.
   *
   * @returns The act with the moments `begin`, `contact` and `end`.
   */
  export function slide(props: ISlide): IAutoMovieStagingGroup {
    return act(props, ({ way, a: surface, b: moving, ...given }) => {
      const a = sharedFrame("@Contact/surface", surface);
      const b = sharedFrame("@Contact/moving", moving);
      return wandering({ ...given, a, b }, (interval) =>
        led("way", interval, b, a, way),
      );
    });
  }

  /** A contact that goes over the surface of a site through places on it. */
  export interface ITrace extends Omit<ISlide, "a" | "way"> {
    /** The site whose surface carries the way. */
    readonly a: IAutoMovieFrameBody;

    /**
     * The places of the way in order. A place in shares keeps its relation to the edges of the
     * surface, so `along` from -1 to 1 goes from edge to edge at any size. A place in metres
     * keeps its distance from the origin of the site.
     *
     * @minItems 1
     */
    readonly places: readonly [
      IAutoMovieStagingCourseSurface.IPoint,
      ...IAutoMovieStagingCourseSurface.IPoint[],
    ];

    /** The attitude of `b` on the way. */
    readonly attitude: IAutoMovieStagingAttitude;

    /** How time runs along it. */
    readonly pace: IAutoMovieStagingPace;
  }

  /**
   * Draw one frame over the surface of a site, through places on it, while both keep touching.
   *
   * A cloth that wipes a table from edge to edge and a finger that follows a route on a screen are
   * this act. {@link slide} takes the way as points in space instead.
   *
   * @returns The act with the moments `begin`, `contact` and `end`.
   */
  export function trace(props: ITrace): IAutoMovieStagingGroup {
    return act(props, ({ places, attitude, pace, b: moving, ...given }) => {
      const b = sharedFrame("@Contact/moving", moving);
      return wandering({ ...given, b }, (interval) => ({
        type: "path",
        id: "way",
        during: interval,
        course: { type: "surface", frame: b, on: given.a, places, attitude },
        pace,
      }));
    });
  }

  /** The parts of a contact that lasts as long as `b` is on its way over `a`. */
  function wandering(
    { arrives, lasts: takes, stance, a, b, ...join }: Omit<ISlide, "way" | "id" | "location">,
    way: (interval: IAutoMovieStagingInterval) => StatementDraft,
  ) {
    const { moments } = meets("contact", arrives, takes);
    const interval: IAutoMovieStagingInterval = during(
      at("contact"),
      at("end"),
    );
    return {
      moments,
      lasting: borne(stance, at("end")),
      way: [
        joined("touches", interval, a, b, {
          ...join,
          begin: arrives === undefined
            ? join.begin
            : approached(join.begin, at("begin")),
        }),
        way(interval),
        ...stood(leading("contact", arrives, at("end")), at("contact"), stance),
      ],
    };
  }

  /** A round surface on another one. */
  export interface IRoll extends IAutoMovieMotionStart, IAutoMovieMotionJoin {
    /** The way of `b` in the axes of `a`. `null`, another statement or joint moves it. */
    readonly way: IAutoMovieMotionWay | null;

    /** How long it rolls. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Let a surface roll on another one without slipping.
   *
   * Its turns are open unless `hold` states them. An open `x` or `z` lets it slip.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function roll(props: IRoll): IAutoMovieStagingGroup {
    return act(props, ({ way, lasts: stays, a: surface, b: moving, ...join }) => {
      const a = way === null ? surface : sharedFrame("@Contact/surface", surface);
      const b = way === null ? moving : sharedFrame("@Contact/moving", moving);
      const { moments, end } = lasts("begin", stays);
      const interval: IAutoMovieStagingInterval = during(at("begin"), end);
      return {
        moments,
        way: [
          joined(
            "rolls",
            interval,
            a,
            b,
            { ...join, hold: { ...OPEN_TURNS, ...join.hold } },
            "surfaces",
          ),
          ...(way === null ? [] : [led("way", interval, b, a, way)]),
        ],
      };
    });
  }

  /** One end that touches several places in turn. */
  export interface IPress extends IAutoMovieMotionStart {
    /** Site of the end. */
    readonly end: IAutoMovieFrameReference;

    /**
     * The places in order.
     *
     * @minItems 1
     */
    readonly sites: readonly [IPress.ISite, ...IPress.ISite[]];

    /** What the end may do there. Absent, what both sites state. */
    readonly hold?: IAutoMovieDirections;

    /** Newtons with which it presses. `null`, what the bodies give. */
    readonly force: IAutoMovieStagingScalar | null;

    /**
     * Metres by which it stands off a place just before and after it touches it.
     *
     * @minimum 0
     */
    readonly clear: IAutoMovieStagingNumber;
  }
  export namespace IPress {
    /** One place. */
    export interface ISite {
      /** The site. Its normal faces that of the end. */
      readonly on: IAutoMovieFrameReference;

      /** When the end is there, counted from when it left the place before. */
      readonly when: AutoMovieMotionWhen;

      /** How long it stays, more than 0. Seconds hold exactly. */
      readonly lasts: AutoMovieMotionWhen;
    }
  }

  /**
   * Touch several places one after another with one end, as on keys, buttons or strings.
   *
   * Several digits are several acts whose moments may overlap.
   *
   * @returns The act with the moments `begin` and `end`, and for each place, counted from
   *   0, `contact0` and `leave0`.
   */
  export function press(props: IPress): IAutoMovieStagingGroup {
    const end: IAutoMovieFrameReference = props.sites.length === 1
      ? props.end : sharedFrame("@Contact/end", props.end);
    const clear = sharedNumber("@Contact/clear", props.clear);
    const held = props.hold === undefined || props.sites.length === 1
      ? props.hold : sharedDirections("@Contact/hold", props.hold);
    const force = props.force === null || props.sites.length === 1
      ? props.force : sharedScalar("@Contact/force", props.force);
    return act(props, ({ sites }) => ({
      moments: [
        ...sites.flatMap((
          { when, lasts: stays }: IPress.ISite,
          index: number,
        ) => [
          comes(`contact${index}`, at(index === 0 ? "begin" : `leave${index - 1}`), when),
          follows(`leave${index}`, at(`contact${index}`), stays),
        ]),
        after("end", at(`leave${sites.length - 1}`), 0),
      ],
      way: sites.map(({ on }: IPress.ISite, index: number): StatementDraft =>
        joined(`touch${index}`, during(at(`contact${index}`), at(`leave${index}`)), on, facing(end), {
          hold: held,
          begin: approached({ over: 0, clear }, at(index === 0 ? "begin" : `leave${index - 1}`)),
          end: { over: 0, clear },
          load: force === null ? undefined : { type: "force" as const, normal: force },
        })),
    }));
  }

  /** An end that moves a joint of a thing. */
  export interface IDrive extends IHold {
    /** The joint of the thing, such as that of a door, a crank, a lever or a slider. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Its values in order, degrees or metres. The first one begins when the end has met it.
     *
     * @minItems 1
     */
    readonly values: readonly [IDrive.IValue, ...IDrive.IValue[]];

    /** How time runs between them. */
    readonly pace: IAutoMovieStagingPace;
  }
  export namespace IDrive {
    /** A value of the joint. */
    export interface IValue {
      /** Degrees or metres. */
      readonly value: IAutoMovieStagingNumber;

      /** When it is reached, counted from the one before, the first one from `contact`. */
      readonly when: AutoMovieMotionWhen;
    }
  }

  /**
   * Move a joint of a thing with an end that holds it.
   *
   * A door, a drawer, a lid, a tap, a switch, a lever, a wheel, a zip, a pedal, a fader, a
   * clapperboard and a fan of cards are things with such a joint.
   *
   * The joint has the stated values and the end goes with it. Nothing is said about the
   * force. A thing that shall answer to the force is held by {@link hold} alone, and a
   * wish moves the end.
   *
   * @returns The act with the moments `begin`, `contact` and `end`, and `value0` and so on
   *   for each value. `lasts` counts from the last one.
   */
  export function drive(props: IDrive): IAutoMovieStagingGroup {
    return act(
      props,
      (
        { arrives, lasts: stays, stance, coordinate, values, pace, a, b, ...join },
      ) => {
        const contact: StatementDraft = arrives === undefined
          ? after("contact", at("begin"), 0)
          : comes("contact", at("begin"), arrives);
        const { moments, end } = lasts(`value${values.length - 1}`, stays);
        // A reference or deferred duration may put contact exactly at the start.
        const wait: readonly StatementDraft[] = arrives === undefined || arrives === 0 ? [] : [{
          type: "lock",
          id: "waits",
          coordinates: [coordinate],
          ...(typeof arrives === "number"
            ? { during: during(at("begin"), at("contact")) }
            : {
                during: during(at("begin"), end),
                while: { type: "not" as const, of: { type: "after" as const, moment: at("contact") } },
              }),
        }];
        const reached = (index: number): IAutoMovieInstantReference =>
          at(index === 0 ? "contact" : `value${index - 1}`);
        return {
          moments: [
            contact,
            ...values.map((
              { when }: IDrive.IValue,
              index: number,
            ): StatementDraft => comes(`value${index}`, reached(index), when)),
            ...moments,
          ],
          lasting: borne(stance, end),
          way: [
            ...wait,
            joined("holds", during(at("contact"), end), a, b, {
              ...join,
              begin: arrives === undefined
                ? join.begin
                : approached(join.begin, at("begin")),
            }),
            {
              type: "keys",
              id: "drives",
              body: coordinate.body,
              pace,
              keys: values.map(({ value }: IDrive.IValue, index: number) => ({
                at: at(`value${index}`),
                values: [
                  stated({ of: coordinate.of, axis: coordinate.axis, value }),
                ],
              })),
            },
            ...stood(leading("contact", arrives, end), at("contact"), stance),
          ],
        };
      },
    );
  }
}
