import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { follows } from "../../../internal/statement/follows";
import { gripped } from "../../../internal/statement/gripped";
import { labelled } from "../../../internal/statement/labelled";
import { returned } from "../../../internal/statement/returned";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import type { AutoMovieMotionHandling } from "../../interaction/handling/AutoMovieMotionHandling";

const own = labelled("Throwing");
const { act, at, borne, leading } = own;

/**
 * Things that are thrown and caught.
 *
 * A thing that is bounced on the ground, or that goes to and fro between ends, is
 * `AutoMovieMotionJuggling.juggle`. A thing that is handed on in a run, such as a baton, is
 * `AutoMovieMotionExchange.handOver` beside the steps of both.
 */
export namespace AutoMovieMotionThrowing {
  /** How a body goes while it throws, catches or hits: the footfalls of a stride, a run-up or a jump. */
  export interface IGoes extends Omit<
    AutoMovieMotionPassage.ICourse,
    keyof IAutoMovieMotionStart
  > {}

  /** A thing that is thrown. */
  export interface IThrowObject extends AutoMovieMotionStrike.ILaunch {
    /**
     * How the body goes from the begin on. An end that touches there is no bearing of the act.
     * Its beat `high` is the moment `goes/high` of the act, so a thing that leaves in the air has
     * that moment as `delivery`. `null`, the bearings alone bear the body.
     */
    readonly goes: IGoes | null;

    /** Ends that hold the thing too and let go before the release, such as the second hand. */
    readonly guides: readonly IThrowObject.IGuide[];

    /** Where the members of the throwing end open, counted from the release. `null`, further statements or nobody say it. */
    readonly opens: AutoMovieMotionHandling.IOpens | null;

    /** Where ends go when the throw has run out, counted from `finish`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }
  export namespace IThrowObject {
    /** An end that only guides. */
    export interface IGuide extends IAutoMovieMotionJoin {
      /** When it lets go, counted from the turning point and before the release. */
      readonly lets: AutoMovieMotionWhen;
    }
  }

  /**
   * Wind up, let a thing go and run on, so that it flies with a speed or to a place.
   *
   * Overarm, underarm, a sidearm, a windmill and a toss are other turning points and ways of the
   * joints. A pass from the chest is a throw with two grips. A stride throw, a throw-in and a
   * javelin have steps in `goes`, and a jump shot or a layup has a flight there, in which the
   * thing leaves. A dart, a stone, a ball, a net and a hat are other things. A bounce pass
   * reaches a place on the ground, and the ground sends it on.
   *
   * @returns The act with the moments `begin`, `turn`, `release`, `finish`, `end`, and
   *   `arrival` where the thing reaches a place. A beat `high` of `goes` comes at `goes/high`.
   */
  export function throwObject({ until, ...props }: IThrowObject): IAutoMovieStagingGroup {
    const { location } = props;
    const cut = until === undefined ? {} : { until: sharedMoment("@Throwing/cut", until) };
    return act({ ...props, ...cut }, ({ goes, guides, opens, returns, ...launch }) => {
      const back = returned(location, at("finish"), returns, own);
      return {
        moments: [
          ...(["turn", "release"] as const).map((name): StatementDraft => after(name, at(`throws/${name}`), 0)), after("finish", at("throws/end"), 0),
          ...(launch.leaves.type === "place" ? [after("arrival", at("throws/arrival"), 0)] : []),
          ...guides.map((
            { lets }: IThrowObject.IGuide,
            index: number,
          ): StatementDraft => comes(`lets${index}`, at("turn"), lets)), back.end,
        ],
        // A throw that is called off still stands.
        lasting: [
          ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") })]),
          AutoMovieMotionStrike.launch({ ...launch, id: "throws", location, from: at("begin") }),
        ],
        way: [
          ...guides.map((
            { lets: _, ...guide }: IThrowObject.IGuide,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.hold({ ...guide, id: `guides${index}`, location, from: at("begin"), lasts: at(`lets${index}`), stance: UNSTATED })),
          ...(opens === null ? [] : [AutoMovieMotionPosture.show({ ...opens, id: "opens", location, from: at("release"), lasts: 0 })]),
          ...back.way,
        ],
      };
    });
  }

  /** A flying thing that is caught. */
  export interface ICatchObject extends IAutoMovieMotionStart {
    /** How the body goes from the begin on, as for a throw. `null`, the bearings alone bear it. */
    readonly goes: IGoes | null;

    /**
     * What takes the thing, each as the holder `a` and the place `b` on it, with the members that
     * close. The holder comes to where the thing flies at that moment.
     *
     * @minItems 1
     */
    readonly holds: readonly [AutoMovieMotionClosing.IGrip, ...AutoMovieMotionClosing.IGrip[]];

    /** When the thing is met, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the members have closed, counted from there. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /** Where the thing is drawn, counted from the contact. The longer the way, the softer the catch. `null`, nobody states it. */
    readonly gives: AutoMovieMotionReach.IThrough.IPlace | null;

    /** How long it is held after it has closed. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** How the body stands when it meets the thing. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Meet a flying thing, close on it and give way with it.
   *
   * One hand, two hands, a glove, a basket and a mouth are other holds. A grounder that is fielded has a
   * low stance, a rebound and a catch of a goalkeeper meet the thing in a flight of `goes`. Whether the
   * thing comes there is said by what sent it. A ball that is stopped with the chest or the
   * thigh and not held is `AutoMovieMotionSport.implementHit` with a small speed.
   *
   * @returns The act with the moments `begin`, `contact`, `closed` and `end`, which comes when the
   *   thing is where it is drawn. The holds outlast it as `lasts` says. A beat `high` of
   *   `goes` comes at `goes/high`.
   */
  export function catchObject(props: ICatchObject): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ goes, holds, arrives, loads, gives, lasts: stays, stance }) => {
        const until = stays === null ? null : at("leaves");
        return {
          moments: [
            comes("contact", at("begin"), arrives),
            follows("closed", at("contact"), loads),
            ...(stays === null ? [] : [comes("leaves", at("closed"), stays)]),
            after("end", at(gives === null ? "closed" : "way/gives/arrival"), 0),
          ],
          lasting: [
            ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") })]),
            ...borne(stance, at("end")),
          ],
          way: [
            ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => until }, own),
            ...stood(leading("contact", arrives, at("end")), at("contact"), stance),
            ...(gives === null ? [] : [brought("gives", location, at("contact"), gives, until)]),
          ],
        };
      },
    );
  }
}
