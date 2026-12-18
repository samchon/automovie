import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPartFootBounce,
  IAutoMovieMotionHumanPartFootPlant,
  IAutoMovieMotionHumanPartFootSlide,
} from "@automovie/interface";

import { prepareFootPlant } from "../../../../internal/motion-compiler/support/prepareFootPlant";

import { HUMAN_FOOT_BEARING } from "../../../../internal/foot-support/HUMAN_FOOT_BEARING";
import { declareFootPattern } from "../../../../internal/foot/declareFootPattern";

/**
 * Declares what one foot does while the rest of the body acts.
 *
 * `plant` states every outcome of a foot that stays: where it bears, how it
 * turns about that point and what it pushes. `keep`, `rock`, `pivot` and `pedal`
 * are shorter ways to say it. To move the feet somewhere, use
 * `AutoMovieMotionHumanStep` or `AutoMovieMotionHumanBase.travel`.
 */
export namespace AutoMovieMotionHumanFoot {
  /** Maximum clearance above the lowest sole point for bearing, in metres. */
  export const BEARING: number = HUMAN_FOOT_BEARING;

  /**
   * Plant a foot on a surface over a window.
   *
   * @param props The foot, the surface, the bearing point, the window, and any
   *   turns about the point or plate pushed.
   * @returns The planted foot.
   */
  export function plant<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFoot.IPlant<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootPlant<Instant>;
  export function plant<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
  ): ReturnType<typeof prepareFootPlant<Instant>>;
  export function plant<Instant extends string>(
    ...args: [Omit<IAutoMovieMotionHumanFoot.IPlant<Instant>, "phases">] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot.IPlant<Instant>]
  ): IAutoMovieMotionHumanPartFootPlant<Instant> | ReturnType<typeof prepareFootPlant<Instant>> {
    if (args.length === 2) return prepareFootPlant(args[0], args[1]);
    const props = args[0];
    return { type: "footPlant", props };
  }

  /**
   * Keep a foot where it stands until it leaves, as before a take-off.
   *
   * @param props The foot and the instant it leaves.
   * @returns The planted foot.
   */
  export function keep<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFoot.IKeep<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootPlant<Instant | "start"> {
    return plant<Instant | "start">({
      side: props.side,
      start: "start",
      end: props.end,
      fall: 0,
    });
  }

  /**
   * Raise a standing foot's heel over its ball, or its toes over its heel, and
   * set it flat again.
   *
   * These are the heel and forefoot rockers of stance (Perry and Burnfield, Gait
   * Analysis, 2nd ed.).
   *
   * @param props The foot, the point that stays, the angle in degrees and the
   *   instants.
   * @returns The rocking foot.
   */
  export function rock<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFoot.IRock<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootPlant<Instant>;
  export function rock<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IRock<Instant>,
  ): ReturnType<typeof prepareFootPlant<Instant>>;
  export function rock<Instant extends string>(
    ...args:
      | [Omit<IAutoMovieMotionHumanFoot.IRock<Instant>, "phases">]
      | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot.IRock<Instant>]
  ): IAutoMovieMotionHumanPartFootPlant<Instant> | ReturnType<typeof prepareFootPlant<Instant>> {
    if (args.length === 2) {
      const operation = rock<Instant>(args[1]);
      return prepareFootPlant(args[0], { ...operation.props, phases: args[1].phases });
    }
    const props = args[0];
    return plant({
      side: props.side,
      point: props.point,
      start: props.start,
      end: props.end,
      fall: 0,
      turns: [
        { time: props.start },
        { time: props.peak, rise: props.angle },
        { time: props.holdEnd ?? props.peak, rise: props.angle },
        { time: props.end },
      ],
    });
  }

  /**
   * Turn a standing foot about its ball or heel, and turn it back if asked.
   *
   * Use it for a punch's rear foot or a round kick's support foot (IBA coaching
   * manual), or for a spin turn (Hase and Stein 1999).
   *
   * @param props The foot, the point that stays, the outward turn and the heel's
   *   rise in degrees, and the instants.
   * @returns The turning foot, held to the act's end.
   */
  export function pivot<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFoot.IPivot<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootPlant<Instant | "end">;
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
  ): ReturnType<typeof prepareFootPlant<Instant>>;
  export function pivot<Instant extends string>(
    ...args:
      | [Omit<IAutoMovieMotionHumanFoot.IPivot<Instant>, "phases">]
      | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot.IPivot<Instant>]
  ): IAutoMovieMotionHumanPartFootPlant<Instant | "end"> | ReturnType<typeof prepareFootPlant<Instant>> {
    if (args.length === 2) {
      const operation = pivot<Instant>(args[1]);
      return prepareFootPlant(args[0], { ...operation.props, phases: args[1].phases });
    }
    const props = args[0];
    return plant<Instant | "end">({
      side: props.side,
      point: props.point,
      start: props.start,
      end: "end",
      fall: 0,
      turns: [
        { time: props.start },
        { time: props.end, yaw: props.yaw, rise: props.heel },
        ...(props.back === undefined ? [] : [{ time: props.back }]),
      ],
    });
  }

  /**
   * Press and release a pedal with the ball of the foot.
   *
   * @param props The foot, the pedal, what moves it, the presses and any transfer
   *   from the floor and back.
   * @returns The foot on the pedal, which publishes `down1`, `up1` and on.
   */
  export function pedal(
    props: Omit<IAutoMovieMotionHumanFoot.IPedal, "phases">,
  ): IAutoMovieMotionHumanPartFootPlant<"start" | "end"> {
    return plant({
      side: props.side,
      target: props.target,
      point: "ball",
      track: "live",
      start: "start",
      end: "end",
      press: {
        articulation: props.articulation,
        pivot: props.pivot,
        strokes: props.presses,
        staging: props.staging,
      },
    });
  }

  /**
   * Slide a standing foot along its support and stop it there.
   *
   * @param props The foot, the window, the travel in metres and the bearing part.
   * @returns The sliding foot.
   */
  export function slide<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFoot.ISlide<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootSlide<Instant> {
    return { type: "footSlide", props };
  }

  /**
   * Bounce a seated foot's heel about its planted ball.
   *
   * @param props The foot, the window, and either the rate with the lift in metres
   *   or the count with the angle in degrees.
   * @returns The bouncing foot.
   */
  export function bounce<Instant extends string>(
    props: IAutoMovieMotionHumanPartFootBounce<Instant>["props"],
  ): IAutoMovieMotionHumanPartFootBounce<Instant> {
    return { type: "footBounce", props };
  }

  /**
   * Bear on a foot where it stands as the action is entered.
   *
   * @param side The foot.
   * @param point The bearing point; the sole when absent.
   * @returns A contact for `AutoMovieMotionHumanBase.support`.
   */
  export function entryContact(
    side: AutoMovieHumanSide,
    point?: "ball",
  ): IAutoMovieMotionHumanBase.ISupportContact<never> {
    return { effector: { type: "foot", side, point } };
  }

  /**
   * Repeat a footprint pattern beside the entered footprints.
   *
   * @param props The lead foot, the pattern in shoulder widths, the footfalls'
   *   windows and the clearance as a share of stature.
   * @returns The steps and the lift for `AutoMovieMotionHumanBase.footwork`.
   */
  export function pattern<Instant extends string>(
    props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
  ): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
    return declareFootPattern(props);
  }
}
