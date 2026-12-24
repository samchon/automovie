import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { during } from "../../../internal/statement/during";
import { follows } from "../../../internal/statement/follows";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionCarrier } from "../../../primitives/act/IAutoMovieMotionCarrier";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** Let a thing go, move a load, or press against it. */
export namespace AutoMovieMotionPropActs {
  /** A thing that is let go. */
  export interface IRelease extends IAutoMovieMotionStart {
    /**
     * What holds it until then. A hand, a hook or a string that flings it along the normal of
     * `a` states that speed as `speed` of its `end`. Without one the thing keeps the speed
     * that it has.
     */
    readonly grip: IAutoMovieMotionJoin;

    /** When it is let go, counted from the begin. */
    readonly lets: AutoMovieMotionWhen;

    /** Where the members open, counted from then. `null`, further statements or nobody say it. */
    readonly opens: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;

    /** When the act is over, counted from the release. Seconds hold exactly. */
    readonly after: AutoMovieMotionWhen;

    /** How the body stands when it lets go. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Let a held thing go. Weight, air and what it meets lead it from then on.
   *
   * @returns The act with the moments `begin`, `open` and `end`.
   */
  export function release(props: IRelease): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ grip, lets, opens, after: rest, stance }) => ({
      moments: [
        after("open", at("way/holds/end"), 0),
        follows("end", at("open"), rest),
      ],
      lasting: borne(stance, at("end")),
      way: [
        AutoMovieMotionContact.hold({
          ...grip,
          id: "holds",
          location,
          from: at("begin"),
          lasts: lets,
          stance: UNSTATED,
        }),
        ...stood(during(at("begin"), at("holds/end")), at("holds/end"), stance),
        ...(opens === null ? [] : [AutoMovieMotionPosture.show({ ...opens, id: "opens", location, from: at("holds/end"), lasts: 0 })]),
      ],
    }));
  }

  /** A load that goes its way under what pushes or pulls it. */
  export interface ITravels {
    /** The variant. */
    readonly type: "travels";

    /** The way of the load. */
    readonly load: IAutoMovieMotionCarrier;

    /** The steps of who moves it. They begin with the load and it stops with them. */
    readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;
  }

  /** Work against a load that stays where it is. */
  export interface IPresses {
    /** The variant. */
    readonly type: "presses";

    /** How long. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /** Work against a load. */
  export interface IPushPull extends IAutoMovieMotionStart {
    /**
     * Each site `b` of the body with the place `a` on the load, face to face. A palm that
     * only pushes leaves the load free to go away from it, and a grip that pulls does not.
     * How hard they press on a load that stays is their `load`.
     *
     * @minItems 1
     */
    readonly handles: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** When they are there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** What becomes of the load. */
    readonly work: ITravels | IPresses;

    /** How the body stands against the load when it meets it, such as how far it leans. */
    readonly stance: IAutoMovieMotionStance;

    /** Where each end goes then, counted from `release`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** When the act is over, counted from the release. Seconds hold exactly. */
    readonly recovers: AutoMovieMotionWhen;
  }

  /**
   * Push, pull or drag a load, on the way or on the spot.
   *
   * No force is stated for a load that moves. Its mass, its friction on the ground and the
   * way it goes ask for one, and the ends that bear the body answer it.
   *
   * @returns The act with the moments `begin`, `contact`, `release` and `end`.
   */
  export function pushPull(props: IPushPull): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ handles, arrives, work, stance, returns, recovers }) => ({
      moments: [after("contact", at("way/works/contact"), 0), after("release", at("way/works/end"), 0), follows("end", at("release"), recovers)],
      // On the way the steps bear the body from the contact on.
      lasting: borne(stance, at(work.type === "travels" ? "contact" : "end")),
      way: [
        AutoMovieMotionPassage.ride({
          id: "works", location, from: at("begin"), seats: handles, balanced: [], arrives, pose: stance,
          carrier: work.type === "travels" ? work.load : null, lasts: work.type === "travels" ? at("walks/end") : work.lasts,
        }),
        ...(work.type === "travels" ? [AutoMovieMotionPassage.steps({ ...work.steps, id: "walks", location, from: at("works/contact") })] : []),
        ...returns.map((
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ) => brought(`returns${index}`, location, at("works/end"), place)),
      ],
    }));
  }
}
