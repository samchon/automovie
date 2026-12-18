import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwim,
  IAutoMovieResult,
} from "@automovie/interface";

import { aquaticDoubleScull } from "../../../internal/aquatic/aquaticDoubleScull";
import { aquaticSwim } from "../../../internal/aquatic/aquaticSwim";

/** Actions on a level water plane. */
export namespace AutoMovieMotionHumanAquatic {
  /**
   * Swim, tread, float or falter at the surface.
   *
   * Enter immersed. The swimmer ends immersed, and another `swim` action can
   * take over from `relax`.
   *
   * @param context The swimmer, the stroke, the water and the cycles.
   * @returns The swim with its `cycle<n>` events.
   */
  export function swim(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { kind, water, count, turn, manner }:
      IAutoMovieMotionHumanSwim.IParams = context.params;
    return aquaticSwim(context, { stroke: kind, water, cycles: count, turn }, manner);
  }

  /** Two rowers on one placed hull, and the stroke the crew is cued from. */
  export interface IDoubleScullProps<
    Instant extends string = string,
  > extends IAutoMovieMotionHumanAquaticCrew.IProps<Instant> {
    /** Zero-based stroke of the hull's drive. */
    readonly stroke: number;
  }

  /** The crew's operations and the cues both rowers share. */
  export interface IDoubleScull<Instant extends string = string> {
    /** The operations of the bow and stroke rowers. */
    readonly crew: IAutoMovieMotionHumanAquaticCrew.IStations<
      IAutoMovieMotionHumanAquaticCrew.IRower<Instant>
    >;

    /** The stroke's `catch` and `extraction` and the `nextCatch`. */
    readonly cues: readonly IAutoMovieMotionHumanAquaticCrew.ICue[];
  }

  /**
   * Row a double scull with two rowers on one hull stroke.
   *
   * The hull's drive moves the seats and the oars, and both rowers follow
   * their own stations on it. The drive phase ends at the extraction and the
   * recovery at the next catch (Cuijpers et al.,
   * https://doi.org/10.1111/sms.12800).
   *
   * @param props The hull, the two stations, the rowed interval and the stroke.
   * @returns Each rower's operations and the shared cues.
   */
  export function doubleScull<Instant extends string>(
    props: IDoubleScullProps<Instant>,
  ): IDoubleScull<Instant> {
    return aquaticDoubleScull(props);
  }

  /** Surface techniques available for an in-place bout. */
  export type SurfaceKind =
    | "frontCrawl"
    | "breaststroke"
    | "backstroke"
    | "dogPaddle"
    | "treadWater"
    | "float"
    | "falter";

  /** A bout on a horizontal water plane. */
  export interface ISurfaceInPlace {
    /** The stroke, float, or loss of swimming rhythm. */
    kind: SurfaceKind;

    /** The water plane's world height in metres. */
    water: number;

    /** Whole cycles. Defaults to three, or one for `falter`, which allows one. */
    cycles?: number;
  }

  /**
   * Swim a stroke, float or falter at the swimmer's entry location.
   *
   * Enter immersed with both hands free. A `falter` dips and reaches a breath
   * within one cycle. Another `swim` action can take over from `relax`.
   *
   * @param context The swimmer, the technique, the water and the cycles.
   * @returns The bout, which ends immersed.
   */
  export function surfaceInPlace(
    context: IAutoMovieMotionHumanActionContext<ISurfaceInPlace>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { kind, ...bout }: ISurfaceInPlace = context.params;
    return aquaticSwim(context, { ...bout, stroke: kind });
  }

  /**
   * Tread water upright at the entry location.
   *
   * @param context The immersed swimmer, the water and the cycles.
   * @returns The treading bout.
   */
  export function treadWater(
    context: IAutoMovieMotionHumanActionContext<Omit<ISurfaceInPlace, "kind">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return aquaticSwim(context, { ...context.params, stroke: "treadWater" });
  }

  /**
   * Float on the back at the entry location.
   *
   * @param context The immersed swimmer, the water and the cycles.
   * @returns The floating bout.
   */
  export function floating(
    context: IAutoMovieMotionHumanActionContext<Omit<ISurfaceInPlace, "kind">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return aquaticSwim(context, { ...context.params, stroke: "float" });
  }
}
