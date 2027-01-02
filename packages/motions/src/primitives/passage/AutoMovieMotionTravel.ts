import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingAttitudeKeyed,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPace,
  IAutoMovieStagingScalar,
  IAutoMovieStagingTolerance,
  IAutoMovieStagingValue,
  IAutoMovieStagingVector3,
} from "@automovie/interface";

import { AHEAD } from "../../internal/statement/AHEAD";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { UP } from "../../internal/statement/UP";
import { after } from "../../internal/statement/after";
import { carried } from "../../internal/statement/carried";
import { clockNumber } from "../../internal/statement/clockNumber";
import { during } from "../../internal/statement/during";
import { follows } from "../../internal/statement/follows";
import { held } from "../../internal/statement/held";
import { isMoment } from "../../internal/statement/isMoment";
import { joined } from "../../internal/statement/joined";
import { labelled } from "../../internal/statement/labelled";
import { leaning } from "../../internal/statement/leaning";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { shifted } from "../../internal/statement/shifted";
import { stated } from "../../internal/statement/stated";
import { sum } from "../../internal/statement/sum";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionCarrier } from "../act/IAutoMovieMotionCarrier";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";

const { act, at, edge, lasts } = labelled("Travel");

/**
 * A thing or an animal goes a stated way as a whole, alone or behind another one.
 *
 * Nothing holds it up and nothing drives it: air, water, road and rail bear it because the way
 * says so, as in animation. Birds, fish, aircraft, spacecraft, ships, cars, trains, lifts and
 * falling leaves are other ways with other parts that move in time with them. The feet of a body
 * that goes on them are stated by `AutoMovieMotionPassage` or `AutoMovieMotionLegs`.
 */
export namespace AutoMovieMotionTravel {
  /** What goes, and how. */
  export interface IGo extends IAutoMovieMotionStart {
    /** Id of the body. */
    readonly body: string;

    /** The frame that goes, with `+Y` up and `+Z` ahead at the begin. */
    readonly frame: IAutoMovieFrameReference;

    /**
     * Where it is at stated seconds or moments, counted from where it was at the begin. The first
     * one is at second 0, and a single one says that it stays, whatever would move it. `null`, its
     * way is stated elsewhere, such as by a leader that it follows.
     *
     * @minItems 1
     */
    readonly marks: readonly [IStay] | readonly [IMark, IMark, ...IMark[]] | null;

    /**
     * `keyed`, its attitude is that of the marks (including explicit bank/roll and pitch).
     * `along`, it looks along the way with `+Y` upright (`leans` is a deprecated alias for `along`,
     * as animation never computes gravity-derived bank angles).
     * A keyed attitude gives turns and turning speeds at moments of their own, in the
     * frame at the begin, even when the way needs only two places.
     */
    readonly faces: "keyed" | "along" | "leans" | IAutoMovieStagingAttitudeKeyed;

    /** What bears it by rolling. */
    readonly rolls?: IRolling;

    /** Joints that go on turning, such as rotors, propellers and hands of a clock. */
    readonly turns?: readonly ITurn[];

    /** Joints with values at stated seconds, such as a rudder, a boom or a door. */
    readonly keys?: readonly IKeys[];

    /** Joints that go to and fro, such as wings, fins, oars and a body that winds. */
    readonly beats?: readonly IBeat[];

    /** How long its parts move, or the moment at which they stop. `null`, to the last travelling mark or to the end of the staging when still or led. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** Greatest error of the way. Absent, that of the staging. */
    readonly tolerance?: IAutoMovieStagingTolerance;
  }

  /** A place on the way, and degrees: nose up, to the left, and over to the right side. */
  export interface IMark extends leaning.IAngles<IAutoMovieStagingNumber>, IAutoMovieFrameOffset.IShift {
    /** Seconds since the begin, or the moment at which it is there, such as a beat. */
    readonly at: IAutoMovieStagingNumber | IAutoMovieInstantReference;

    /** Metres per second there. Absent, it follows from the neighbours. */
    readonly velocity?: IAutoMovieStagingVector3;

    /** Degrees per second turning speed there, for `faces: "keyed"`. Absent, it follows from the neighbours. */
    readonly rate?: IAutoMovieStagingVector3;
  }

  /** A single place is held from the beginning, without a departure velocity. */
  export interface IStay extends IMark {
    readonly at: 0;
    readonly velocity?: never;
  }

  /** Surfaces that roll on a ground, so that they turn with the way. */
  export interface IRolling {
    /** What they roll on. */
    readonly on: IAutoMovieFrameReference;

    /** The sites of the treads. */
    readonly treads: readonly IAutoMovieFrameReference[];
  }

  /** A joint that goes on turning. */
  export interface ITurn {
    /** The joint. */
    readonly joint: IJoint;

    /** Degrees or metres in a second. */
    readonly rate: IAutoMovieStagingScalar;

    /**
     * Seconds in which it takes up the rate, and in which it comes to rest again at the end of the act.
     * Absent, it has the rate from the first second to the last, as a propeller that already turned
     * and still turns when the staging or the next act takes over.
     *
     * @minimum 0
     */
    readonly ramp?: IAutoMovieStagingNumber;
  }

  /** A joint with its values. */
  export interface IKeys {
    /** The joint. */
    readonly joint: IJoint;

    /** How time runs between the stated values. */
    readonly pace: IAutoMovieStagingPace;

    /**
     * Seconds since the begin, each with its value in degrees or metres.
     *
     * @minItems 1
     */
    readonly values: readonly (readonly [second: IAutoMovieStagingNumber, value: IAutoMovieStagingValue["value"]])[];
  }

  /** Joints of one body that beat together, or one after another as a wave runs over them. */
  export interface IBeat {
    /** The joints in the order in which the wave runs, each with its degrees or metres to either side. */
    readonly joints: readonly (IJoint & { readonly size: IAutoMovieStagingNumber })[];

    /** Seconds from beat to beat, which may change over time. */
    readonly period: IAutoMovieStagingScalar;

    /** Seconds by which each joint is later than the one before it. Absent, all beat together. */
    readonly trails?: IAutoMovieStagingNumber;

    /** Share of a period by which it is ahead. Absent, not at all. */
    readonly ahead?: IAutoMovieStagingNumber;

    /** Seconds in which it swells and dies away. */
    readonly ramp: IAutoMovieStagingNumber;

    /** Seconds since the begin between which it beats. The whole time when absent. */
    readonly from?: IAutoMovieStagingNumber;
    readonly to?: IAutoMovieStagingNumber;
  }

  /** A joint of the body, and its axis where it has several. */
  export type IJoint = Pick<IAutoMovieCoordinateReference, "of" | "axis">;

  /**
   * Go a stated way, while wheels, wings, rotors, fins and other parts move in time with it.
   *
   * @returns The act with the moments `begin` and `end`. Without marks and a time it has no `end`.
   */
  export function go(props: IGo): IAutoMovieStagingGroup {
    const { location, body } = props;
    return act(props, (
      { frame: moving, marks, faces, rolls, turns = [], keys = [], beats = [], lasts: stays, tolerance },
    ) => {
      const frame = sharedFrame("@Travel/frame", moving);
      const second = (seconds?: IAutoMovieStagingNumber) => at("begin", seconds);
      const last = marks?.at(-1);
      const staying = marks?.length === 1;
      const begin = at("begin");
      const end = last === undefined && stays === null ? null : at("end");
      const all = during(begin, end);
      const displacement = ({ x, y, z, along }: IMark): IAutoMovieFrameOffset.IShift =>
        stated({ x, y, z, along });
      const clocks: StatementDraft[] = [];
      const station = (mark: IMark, index: number): readonly [IAutoMovieInstantReference, IMark] => {
        if (typeof mark.at === "number") return [second(mark.at), mark];
        // Position, attitude and the path's end must name the same draw.
        const id: string = `mark${index}`;
        clocks.push(isMoment(mark.at)
          ? after(id, mark.at, 0)
          : after(id, begin, clockNumber(`@Travel/${id}.at`, mark.at)));
        return [at(id), mark];
      };
      const stations: readonly (readonly [IAutoMovieInstantReference, IMark])[] = !marks
        ? []
        : staying ? [[begin, marks[0]], [at("end"), marks[0]]] : marks.map(station);
      const keyed = (): IAutoMovieStagingAttitudeKeyed => {
        const [when, first] = stations[0]!;
        const { yaw = 0, pitch = 0, roll = 0 } = first;
        const fixed = staying || (
          typeof yaw === "number" && typeof pitch === "number" && typeof roll === "number" &&
          stations.every(([, mark]) =>
            (mark.yaw ?? 0) === yaw && (mark.pitch ?? 0) === pitch && (mark.roll ?? 0) === roll && mark.rate === undefined)
        );
        return {
          type: "keyed",
          keys: fixed
            ? [{ at: when, rotation: leaning({ yaw, pitch, roll }) }]
            : stations.map(([moment, mark]) => stated({ at: moment, rotation: leaning(mark), rate: mark.rate })),
        };
      };
      return {
        moments: [
          ...clocks,
          ...(stays !== null ? [follows("end", begin, stays)] : last === undefined ? [] : [
            after("end", staying ? edge("way/goes", "end") : stations.at(-1)![0], 0),
          ]),
        ],
        way: [
          ...(stations.length === 0 ? [] : [stated({
            type: "path" as const, id: "goes", during: during(begin, staying && stays === null ? null : stations.at(-1)![0]), pace: { type: "keyed" as const }, tolerance,
            course: {
              type: "points" as const, frame,
              // One stationary mark has one shift, including any draw in it.
              in: staying ? shifted(held(frame, begin), displacement(marks[0])) : held(frame, begin),
              points: stations.map(([when, mark]) => staying
                ? { place: ORIGIN, at: when }
                : stated({ place: ORIGIN, shift: displacement(mark), at: when, velocity: mark.velocity })),
              attitude: typeof faces === "object" ? faces : faces === "keyed"
                ? keyed()
                : { type: "along" as const, axis: AHEAD, upright: UP },
            },
          })]),
          ...(rolls === undefined ? [] : rolling(location, rolls, end)),
          ...turns.map((
            { joint, rate, ramp }: ITurn,
            index: number,
          ): StatementDraft => ({
            type: "path", id: `turns${index}`, during: all, pace: ramp === undefined ? { type: "keyed" } : { type: "even", ramp }, course: { type: "rate", coordinate: { body, ...joint }, rate },
          })),
          ...keys.map((
            { joint, pace, values }: IKeys,
            index: number,
          ): StatementDraft => ({
            type: "keys", id: `keys${index}`, body, pace,
            keys: values.map(([seconds, value]: IKeys["values"][number], order: number) => ({
              at: second(clockNumber(`@Travel/keys${index}.time${order}`, seconds)),
              values: [{ ...joint, value } satisfies IAutoMovieStagingValue],
            })),
          })),
          ...beats.map((
            { joints, period, trails: spacing, ahead, ramp, from, to }: IBeat,
            index: number,
          ): StatementDraft => {
            const trails = spacing === undefined ? undefined : sharedNumber(`@Travel/trails${index}`, spacing);
            return AutoMovieMotionPosture.layOver({
              id: `beats${index}`,
              location,
              from: from === undefined ? begin : second(clockNumber(`@Travel/beats${index}.from`, from)),
              lasts: to === undefined ? end : second(clockNumber(`@Travel/beats${index}.to`, to)),
              ramp,
              law: stated({ type: "wave" as const, period, phase: ahead, sines: [{ amplitude: 1, phase: 0 }] }),
              on: joints.map(({ size, ...joint }: IBeat["joints"][number], order: number) => stated({
                type: "coordinate" as const, coordinate: { body, ...joint }, factor: size, delay: trails === undefined ? undefined : sum({ value: trails, factor: order }),
              })),
            });
          }),
        ],
      };
    });
  }

  /** A course beside parts that move by themselves. */
  export interface ICarry extends IAutoMovieMotionStart {
    /** The way, its pace and how far it may be missed. */
    readonly carrier: IAutoMovieMotionCarrier;

    /** How long the way takes. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Lead a frame along any course while other acts move its parts.
   *
   * The course may be points in any frame, a rate, a route or a way on a surface. A swimmer behind
   * the strokes, a dancer on a turntable and a boat under its rowers are other courses. `go`
   * states the marks of a way itself.
   *
   * @returns The act with `begin` and, for a finite duration, `end`.
   */
  export function carry(props: ICarry): IAutoMovieStagingGroup {
    return act(props, ({ carrier, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: [carried(carrier, during(at("begin"), end))],
      };
    });
  }

  /** Bodies that go after another one. */
  export interface IFollow extends IAutoMovieMotionStart {
    /** What they go after: a frame of an animal, a vehicle or a guide that nobody sees. */
    readonly leader: IAutoMovieFrameReference;

    /**
     * Who goes after it.
     *
     * @minItems 1
     */
    readonly members: readonly [IMember, ...IMember[]];

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /** One that goes after the leader. */
  export interface IMember {
    /** The frame of it that has the place. */
    readonly frame: IAutoMovieFrameReference;

    /**
     * Seconds by which it does the same later.
     *
     * @minimum 0
     */
    readonly later: IAutoMovieStagingNumber;

    /** Its place in the axes of the leader as this one then was. */
    readonly aside: IAutoMovieFrameOffset.IShift;

    /**
     * What it keeps of that place and attitude. Absent, all of it. With bounds in place of 0 it
     * has room for ways of its own, such as those of insects in a swarm.
     */
    readonly hold?: IAutoMovieDirections;

    /** What bears it by rolling. */
    readonly rolls?: IRolling;
  }

  /**
   * Go after a leader, each one a little later and beside the way.
   *
   * A flock, a school, a swarm, a column of soldiers, cars in a queue, carriages of a train and a
   * foal beside its mare are other delays and places. Nobody measures the neighbours: a gap is as
   * long as the leader goes in the time between.
   *
   * @returns The act with `begin` and, for a finite duration, `end`.
   */
  export function follow(props: IFollow): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ leader: guide, members, lasts: stays }) => {
      const leader: IAutoMovieFrameReference = members.length === 1
        ? guide : sharedFrame("@Travel/leader", guide);
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: members.flatMap(
          (
            { frame, later, aside, hold, rolls }: IMember,
            index: number,
          ): readonly StatementDraft[] => [
            joined(
              `follows${index}`,
              during(at("begin"), end),
              shifted(
                later === 0
                  ? leader
                  : { type: "delayed", frame: leader, seconds: later },
                aside,
              ),
              frame,
              { hold, lead: 1 },
            ),
            ...(rolls === undefined ? [] : rolling(location, rolls, end, index)),
          ],
        ),
      };
    });
  }

  /** A thing on wheels, runners or nothing at all that is drawn at one place. */
  export interface ITow extends IAutoMovieMotionStart {
    /** Where it is drawn: a hitch, a hook, a collar, a hand. */
    readonly by: IAutoMovieFrameReference;

    /** What of it is drawn there: a coupling, the end of a shaft, an eye. */
    readonly at: IAutoMovieFrameReference;

    /** How it may turn there. Absent, what both sites state. */
    readonly hold?: IAutoMovieDirections;

    /** The wheels on which it rolls. They keep it on its track, so it cuts the bend as a trailer does. */
    readonly rolls?: IRolling;

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Draw a thing behind something that goes its own way.
   *
   * A cart behind a horse, a trailer behind a car, carriages of a tram, a plough and a sledge are
   * drawn so. Several in a row are several acts, each drawn by the one ahead of it.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function tow(props: ITow): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ by, at: coupling, hold, rolls, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: [
          joined(
            "drawn",
            during(at("begin"), end),
            by,
            coupling,
            { hold },
          ),
          ...(rolls === undefined ? [] : rolling(location, rolls, end)),
        ],
      };
    });
  }
}

/** Each tread rolls on the ground for as long as the act lasts. */
function rolling(
  location: IAutoMovieMotionStart["location"],
  { on, treads }: AutoMovieMotionTravel.IRolling,
  end: IAutoMovieInstantReference | null,
  member: number = 0,
): readonly IAutoMovieStagingGroup[] {
  if (treads.length === 0) return [];
  // Each tread has a public contact path and end. Only the departure is common.
  const from = at("begin");
  const ground: IAutoMovieFrameReference = treads.length === 1
    ? on : sharedFrame(`@Travel/ground${member}`, on);
  return treads.map((tread, index) =>
    AutoMovieMotionContact.roll({
      id: `rolls${member}-${index}`,
      location,
      from,
      a: ground,
      b: tread,
      way: null,
      lasts: end,
    }),
  );
}
