import type {
  IAutoMovieMotionCoursePath,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelStride,
  IAutoMovieMotionTravelTrail,
  IAutoMovieMotionTravelWings,
} from "@automovie/interface";

import { AutoMovieMotionSnake } from "../../entity/animal/AutoMovieMotionSnake";

/** Footfalls, body motion and wing strokes of invertebrates. */
export namespace AutoMovieMotionInvertebrate {
  /** Distinct left and right planting effector IDs on one body pair. */
  export type ILegPair = Required<IAutoMovieMotionTravelStride.IPair>;

  /** A constant stride frequency in hertz and its window in film seconds. */
  export type IStride = Pick<IAutoMovieMotionTravelStride, "start" | "end" | "frequency">;

  /** An alternating stride of a body with any number of leg pairs. */
  export interface IAlternating extends IStride {
    /** The pairs from front to back, at least one. */
    pairs: readonly ILegPair[];
  }

  /** A stride for a six-legged insect with all its feet. */
  export interface ITripod extends IStride {
    /** The front, middle and hind pairs in that order. */
    pairs: readonly [ILegPair, ILegPair, ILegPair];
  }

  /** A stride for an eight-legged spider with all its feet. */
  export interface ITetrapod extends IStride {
    /** The spider's four pairs from front to back. */
    pairs: readonly [ILegPair, ILegPair, ILegPair, ILegPair];
  }

  /** A body segment and the feet it carries. */
  export interface ISegment extends IAutoMovieMotionTravelTrail.ILink {
    /** Pairs in front-to-back order; empty for a legless segment. */
    pairs: readonly IAutoMovieMotionTravelStride.IPair[];
  }

  /** A segmented body along a path, with an authored leg wave. */
  export interface IMyriapodTravel extends Pick<
    IAutoMovieMotionCoursePath,
    "path" | "run"
  > {
    /** Body segments from head to tail, with at least one leg pair in all. */
    segments: readonly ISegment[];

    /** The leg wave on the same film clock as the head's path distance. */
    stride: Omit<IAutoMovieMotionTravelStride, "type" | "pairs">;
  }

  /** The wing settings for a single mirrored stroke, including coupled wings. */
  export interface IWings extends Omit<
    IAutoMovieMotionTravelWings,
    "type" | "mode"
  > {
    /** Elevation strokes, horizontal hover sweep or a held spread glide. */
    mode: "flap" | "flapGlide" | "hover" | "glide";
  }

  /** Body lengths and wave for a nematode's lateral undulation. */
  export type IWormUndulation = Omit<AutoMovieMotionSnake.ISerpentine, "bias">;

  /**
   * Time a stride of two sets of feet that take turns, each bearing for half of it.
   *
   * Neighbours along a side and the two feet of a pair are in different sets. Use it
   * for a body with any number of leg pairs, such as a lobster. {@link insectTripod}
   * and {@link spiderTetrapod} are its cases of three and four pairs.
   */
  export function alternating(
    props: IAlternating,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      travels: [
        { type: "stride", ...props, duty: 0.5, lag: 0.5, opposition: 0.5 },
      ],
    };
  }

  /**
   * Time an insect's alternating tripod stride.
   *
   * The front left, middle right and hind left touch down at phase 0 and the
   * other three half a stride later, each bearing for half the stride.
   *
   * @see {@link https://doi.org/10.1242/jeb.078139 | Wosnitza et al. on tripod coordination in Drosophila}
   */
  export function insectTripod(props: ITripod): IAutoMovieMotionMovementEntity {
    return alternating(props);
  }

  /**
   * Time a spider's alternating tetrapod stride.
   *
   * The first and third right feet and the second and fourth left feet touch
   * down at phase 0 and their partners half a stride later, each group bearing
   * for half the stride.
   *
   * @see {@link https://doi.org/10.1242/jeb.128.1.427 | Shultz on terrestrial spider footfalls}
   */
  export function spiderTetrapod(
    props: ITetrapod,
  ): IAutoMovieMotionMovementEntity {
    return alternating(props);
  }

  /**
   * Draw a centipede or millipede after its head along a path.
   *
   * Give one gait pair per leg-bearing centipede segment, or each millipede
   * segment's pairs in order. `stride.lag` delays each pair ahead of the one
   * behind by that share of a stride; a lag in (0.5, 1) sends the wave
   * tailward.
   *
   * @see {@link https://doi.org/10.1242/jeb.244688 | Diaz et al. on direct and retrograde centipede stepping}
   * @todo Waits for a trail that reads the lengths and the gaps of its segments from
   *   a model. Then a segment is named by its link alone.
   */
  export function myriapodTravel(
    props: IMyriapodTravel,
  ): IAutoMovieMotionMovementEntity {
    const { segments, stride, path, run } = props;
    return {
      type: "entity",
      course: { type: "path", path, run },
      travels: [
        {
          type: "trail",
          links: segments.map(
            (
              { id, length, gap }: ISegment,
            ): IAutoMovieMotionTravelTrail.ILink => ({
              id,
              length,
              ...(gap === undefined ? {} : { gap }),
            }),
          ),
        },
        {
          type: "stride",
          ...stride,
          pairs: segments.flatMap(
            (
              { pairs }: ISegment,
            ): readonly IAutoMovieMotionTravelStride.IPair[] => pairs,
          ),
        },
      ],
    };
  }

  /**
   * Stroke an insect's or a butterfly's mirrored wings.
   *
   * `flap` and `flapGlide` stroke in elevation, `hover` sweeps horizontally and
   * `glide` holds the wings spread. A butterfly's forewing and hindwing share
   * one stroke per side.
   *
   * @see {@link https://doi.org/10.1088/1748-3182/5/2/026003 | Tanaka and Shimoyama on simple flapping in swallowtails}
   * @see {@link https://pubmed.ncbi.nlm.nih.gov/24554578/ | Nabawy and Crowther on hovering insect flight}
   */
  export function insectWings(props: IWings): IAutoMovieMotionMovementEntity {
    return { type: "entity", travels: [{ type: "wings", duty: 1, ...props }] };
  }

  /**
   * Undulate a nematode laterally in XZ with its head at the origin.
   *
   * @see {@link https://doi.org/10.1073/pnas.1003016107 | Fang-Yen et al. on travelling body waves in nematodes}
   */
  export function wormUndulation(
    props: IWormUndulation,
  ): IAutoMovieMotionMovementEntity {
    return AutoMovieMotionSnake.serpentine(props);
  }
}
