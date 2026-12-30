import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { brought } from "../../../internal/statement/brought";
import { labelled } from "../../../internal/statement/labelled";
import { standing } from "../../../internal/statement/standing";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";

const { act, at, borne } = labelled("Carrying");

/**
 * Loads that one or more holders move and carry.
 *
 * One holder takes a load up with `AutoMovieMotionHandling.pickUp` and sets it down with `putDown`.
 * Further ones lift it too and let go with the first one by `AutoMovieMotionGrappling.hold` beside
 * both acts.
 *
 * The holders may be two hands, two people, a trunk or a fork. Which of them leads the load
 * is `lead` of each grip. The weight of the load acts on whoever holds it, by the masses of
 * the rigs, and `balanced` keeps both together over what bears them.
 */
export namespace AutoMovieMotionCarrying {
  /** What every act takes that moves a load which is held already. */
  export interface IHeld extends IAutoMovieMotionStart {
    /**
     * Each holder `a` with its place `b` on the load, while the act lasts. Empty, statements
     * of the author hold it.
     */
    readonly grips: readonly IAutoMovieMotionJoin[];
  }

  /** A load that is moved on a surface. */
  export interface ISlideOnSurface extends IHeld {
    /**
     * Site `a` of the surface and site `b` of the load, face to face, with the directions
     * open along which it slides.
     */
    readonly surface: Pick<AutoMovieMotionContact.ISlide, "a" | "b" | "hold" | "load" | "friction">;

    /** The way of the load in the axes of the surface. */
    readonly way: AutoMovieMotionContact.ISlide["way"];

    /** How long the way takes. */
    readonly lasts: AutoMovieMotionWhen;

    /** How the body stands at the begin. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Move a load along the surface that bears it.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function slideOnSurface(
    props: ISlideOnSurface,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ grips, surface, way, lasts, stance }) => ({
      moments: [after("end", at("way/slides/end"), 0)],
      lasting: borne(stance, at("end")),
      way: [
        AutoMovieMotionContact.slide({
          ...surface,
          b: AutoMovieMotionFrame.facing(surface.b),
          id: "slides",
          location,
          from: at("begin"),
          way,
          lasts,
          stance: standing(stance),
        }),
        ...holding(props, grips),
      ],
    }));
  }

  /** A body that turns with its load. */
  export interface ITurn
    extends
      IHeld,
      Omit<AutoMovieMotionPassage.ITurn, keyof IAutoMovieMotionStart> {}

  /**
   * Turn with a load on the ends that bear the body. A turn with steps is {@link carry}.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function turn(props: ITurn): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ grips, from: _from, until: _until, ...turns }) => ({
      moments: [after("end", at("way/turns/end"), 0)],
      way: [
        AutoMovieMotionPassage.turn({
          ...turns,
          id: "turns",
          location,
          from: at("begin"),
        }),
        ...holding(props, grips),
      ],
    }));
  }

  /** A load that is carried from place to place. */
  export interface ICarry extends IHeld {
    /** The steps of who carries it. Several bodies give their ends to one gait or walk by acts of their own. */
    readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;

    /**
     * How a frame of the load is kept on the way, such as level for a tray, or before the
     * trunk. State only what shall be kept. `null`, the grips decide it.
     */
    readonly keeps: AutoMovieMotionReach.IThrough.IPlace | null;

    /** Where a frame of the load is at the last step. `null`, nobody states it. */
    readonly arrival: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives"> | null;
  }

  /**
   * Walk with a load that one or more holders keep.
   *
   * A box, a crate, furniture, a stretcher, a child and a casualty are this act with other
   * grips. A tray is level in `keeps`.
   *
   * @returns The act with the moments `begin` and `end`, at which the last step is done.
   */
  export function carry(props: ICarry): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ grips, steps, keeps, arrival }) => ({
      moments: [after("end", at("way/walks/end"), 0)],
      way: [
        AutoMovieMotionPassage.steps({
          ...steps,
          id: "walks",
          location,
          from: at("begin"),
        }),
        ...holding(props, grips),
        ...(arrival === null ? [] : [brought("arrives", location, at("begin"), { ...arrival, arrives: at("walks/end") })]),
        ...(keeps === null ? [] : [brought("keeps", location, at("begin"), keeps, at("end"))]),
      ],
    }));
  }

  /** The body stands while the loads hang. */
  export interface IStands {
    /** The variant. */
    readonly type: "stands";

    /** What bears it, for how long, and how it stands. Name the loads in `balanced` too. */
    readonly bears: Omit<AutoMovieMotionContact.IBear, keyof IAutoMovieMotionStart | "lasts"> & { readonly lasts: AutoMovieMotionWhen };
  }

  /** The body walks with them. */
  export interface IWalks {
    /** The variant. */
    readonly type: "walks";

    /** Its steps. */
    readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;
  }

  /** Loads that hang from their holders. */
  export interface ICarryHang extends IAutoMovieMotionStart {
    /**
     * The loads.
     *
     * @minItems 1
     */
    readonly loads: readonly [ICarryHang.ILoad, ...ICarryHang.ILoad[]];

    /** What the body does meanwhile. */
    readonly moves: IStands | IWalks;
  }
  export namespace ICarryHang {
    /** One load. */
    export interface ILoad {
      /**
       * The holder `a` and the place `b` on the load. A load that hangs plumb has open turns
       * there. `null`, a statement of the author holds it.
       */
      readonly grip: IAutoMovieMotionJoin | null;

      /** Where a frame of the load or of the holder is kept, such as before the trunk. `null`, nobody states it. */
      readonly place: AutoMovieMotionReach.IThrough.IPlace | null;

      /** How the limb that holds it hangs, such as nearly straight and clear of the body. `null`, nobody states it. */
      readonly limb: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;
    }
  }

  /**
   * Let loads hang from their holders, or keep each at its place, standing or walking.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function carryHang(props: ICarryHang): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ loads, moves }) => ({
      moments: [after("end", at("way/moves/end"), 0)],
      way: [
        moves.type === "stands"
          ? AutoMovieMotionContact.bear({ ...moves.bears, id: "moves", location, from: at("begin") })
          : AutoMovieMotionPassage.steps({ ...moves.steps, id: "moves", location, from: at("begin") }),
        ...loads.flatMap((
          { grip, place, limb }: ICarryHang.ILoad,
          index: number,
        ): readonly StatementDraft[] => [
          ...(grip === null ? [] : [AutoMovieMotionContact.hold({ ...grip, id: `grips${index}`, location, from: at("begin"), lasts: at("end"), stance: UNSTATED })]),
          ...(place === null ? [] : [brought(`places${index}`, location, at("begin"), place, at("end"))]),
          ...(limb === null ? [] : [AutoMovieMotionPosture.show({ ...limb, id: `limbs${index}`, location, from: at("begin"), lasts: at("end") })]),
        ]),
      ],
    }));
  }

  /** The grips of an act that lasts to its `end`. */
  function holding(
    { location }: IAutoMovieMotionStart,
    grips: readonly IAutoMovieMotionJoin[],
  ): readonly StatementDraft[] {
    return grips.map(
      (grip: IAutoMovieMotionJoin, index: number): StatementDraft =>
        AutoMovieMotionContact.hold({
          ...grip,
          id: `grips${index}`,
          location,
          from: at("begin"),
          lasts: at("end"),
          stance: UNSTATED,
        }),
    );
  }
}
