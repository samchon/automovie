import type {
  IAutoMovieCoordinateReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPace,
} from "@automovie/interface";

import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { labelled } from "../../internal/statement/labelled";
import { returned } from "../../internal/statement/returned";
import { stated } from "../../internal/statement/stated";
import type { IAutoMovieMotionBearing } from "../../primitives/act/IAutoMovieMotionBearing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";

const own = labelled("VehicleCabin");
const { act, at, borne } = own;

/**
 * Work at the controls of a thing, whose joints move while ends take and leave them.
 *
 * One lever that one end holds all the time is `AutoMovieMotionContact.drive`, a button is
 * `AutoMovieMotionContact.press`, and a body that is only carried is `AutoMovieMotionPassage.ride`.
 */
export namespace AutoMovieMotionVehicleCabin {
  /** A joint of the thing and its way. */
  export interface IDriven {
    /** The joint, such as that of a wheel, a pedal, a lever, a latch or a door. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Its values in order. The first one is the value from which it sets out, and a value that
     * stands twice in a row is kept between both.
     *
     * @minItems 2
     */
    readonly values: readonly [IDriven.IValue, IDriven.IValue, ...IDriven.IValue[]];

    /** How time runs between them. */
    readonly pace: IAutoMovieStagingPace;
  }
  export namespace IDriven {
    /** A value of the joint. */
    export interface IValue {
      /** Name of the beat of `goes` at which it has the value, or `begin`. */
      readonly beat: string;

      /** Degrees or metres. */
      readonly value: IAutoMovieStagingNumber;
    }
  }

  /** Something that points between two beats. */
  export interface IAim
    extends
      Omit<AutoMovieMotionReach.ILook, keyof IAutoMovieMotionStart | "lasts">,
      AutoMovieMotionPassage.ICourse.ISpan {}

  /** Work at controls. */
  export interface IOperate extends IAutoMovieMotionStart {
    /**
     * What the body does from beat to beat: which end holds what between which beats, and how
     * the body then is. An end that changes its place has a contact for each. While it holds a
     * moving control it goes along, and `lead` of the contact says so.
     */
    readonly goes: Omit<AutoMovieMotionPassage.ICourse, keyof IAutoMovieMotionStart>;

    /** The joints that move. A joint that no row names answers to the forces alone. */
    readonly drives: readonly IDriven[];

    /** What looks where: a mirror, a gauge, the way ahead, the lane behind the shoulder. Its `arrives` counts from its first beat. */
    readonly aims: readonly IAim[];

    /** Where ends go then, counted from `worked`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What bears the body in the whole act, such as a seat, a back and a footrest. An end that `goes` moves is none. */
    readonly bearings: readonly IAutoMovieMotionBearing[];
  }

  /**
   * Work the controls of a thing with ends that change their places.
   *
   * It steers hand over hand or from grip to grip, backs up with an arm over the seat beside,
   * changes gear with clutch, throttle and lever, starts an engine with a foot on the brake,
   * and flies with yoke and throttle. Opening a door from the inside, getting out over its sill
   * and shutting it from outside is this act too, with contacts of seat, feet and hands in
   * `goes`. So is any machine that several bodies serve. How the vehicle itself goes is stated
   * beside the act.
   *
   * @returns The act with the moments `begin`, `worked`, at which the last beat is over, and
   *   `end`. A beat `shifted` comes at `way/goes/shifted`.
   */
  export function operate(props: IOperate): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ goes, drives, aims, returns, bearings }) => {
      const back = returned(location, at("worked"), returns, own);
      return {
        moments: [after("worked", at("way/goes/end"), 0), back.end],
        lasting: borne({ bearings, balanced: [] }, at("end")),
        way: [
          AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") }),
          ...drives.map((
            { coordinate: { body, of, axis }, values: [first, ...others], pace }: IDriven,
            index: number,
          ): StatementDraft => {
            const key = ({ beat, value }: IDriven.IValue): AutoMovieMotionPosture.IPlay.IKey => ({ when: beatOf(beat), values: [stated({ of, axis, value })] });
            return AutoMovieMotionPosture.play({ id: `drives${index}`, location, from: at("begin"), body, pace, keys: [key(first), ...others.map(key)] });
          }),
          ...aims.map((
            { from, to, ...look }: IAim,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...look, id: `aims${index}`, location, from: beatOf(from), lasts: to === null ? null : beatOf(to) })),
          ...back.way,
        ],
      };
    });
  }

  function beatOf(
    moment: AutoMovieMotionPassage.ICourse.IMoment,
  ): IAutoMovieInstantReference {
    if (typeof moment !== "string") return moment;
    return at(moment === "begin" ? moment : `goes/${moment}`);
  }
}
