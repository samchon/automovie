import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionWing,
  type IAutoMovieEngineMotionChainAlong,
  type IAutoMovieEngineMotionChainWaveSerpenoid,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

/** Action templates for invertebrate footfalls, body motion and wing poses. */
export namespace AutoMovieMotionInvertebrate {
  /** Distinct left and right planting effector IDs on one body pair. */
  export type ILegPair = Required<AutoMovieEngineMotionCycle.IMetachronalPair>;

  /** A constant stride frequency in hertz and its window in film seconds. */
  export type IStride = Pick<
    IAutoMovieMotionCycle.ITime,
    "start" | "end" | "frequency"
  >;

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

  /** A body segment and its gait pair bindings. */
  export interface ISegment extends IAutoMovieEngineMotionChainAlong.ILink {
    /** Pairs in front-to-back order. Use an empty tuple for a legless segment. */
    pairs:
      | readonly []
      | readonly [AutoMovieEngineMotionCycle.IMetachronalPair]
      | readonly [
          AutoMovieEngineMotionCycle.IMetachronalPair,
          AutoMovieEngineMotionCycle.IMetachronalPair,
        ];
  }

  /** The clock and phase settings for a metachronal leg wave. */
  export interface IWaveStride
    extends IStride, Omit<AutoMovieEngineMotionCycle.IMetachronal, "pairs"> {}

  /** A segmented body along a prepared path, with an authored leg wave. */
  export interface IMyriapodTravel extends Omit<
    IAutoMovieEngineMotionChainAlong.IProps,
    "links"
  > {
    /** Body segments from head to tail, with at least one leg pair in all. */
    segments: readonly ISegment[];

    /** The leg wave on the same film clock as the head's path distance. */
    stride: IWaveStride;
  }

  /** World body frames and the corresponding stride clock. */
  export interface IMyriapodPlan {
    /** Leading-point frames, in input segment order, and total occupied span. */
    body: IAutoMovieEngineMotionChainAlong.ILaid;

    /** A `stride` cycle with footfalls in segment, pair and left-right order. */
    stride: IAutoMovieMotionCycle.IPlanned;
  }

  /** A prepared stride or the metachronal kernel's refusal. */
  export type IStrideResult =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionCycle.IPlanned>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionCycle.MetachronalRefusal>;

  /** A prepared body and stride, or the first chain or leg-wave refusal. */
  export type IMyriapodResult =
    | IAutoMovieMotionPreparationSuccess<IMyriapodPlan>
    | IAutoMovieEngineRefusal<
        | IAutoMovieEngineMotionChainAlong.RefusalKind
        | AutoMovieEngineMotionCycle.MetachronalRefusal
      >;

  /** The wing settings for a single mirrored stroke, including coupled wings. */
  export interface IWings extends Omit<
    AutoMovieEngineMotionWing.IProps,
    "duty" | "mode"
  > {
    /** Elevation strokes, horizontal hover sweep or a held spread glide. */
    mode: "flap" | "flapGlide" | "hover" | "glide";

    /** Active share of a `flapGlide` period, in (0, 1]. Defaults to 1. */
    duty?: number;
  }

  /** Body lengths and wave for a nematode's lateral undulation. */
  export type IWormUndulation = Omit<
    IAutoMovieEngineMotionChainWaveSerpenoid,
    "type" | "plane" | "bias"
  >;

  /**
   * Time an insect's alternating tripod stride.
   *
   * The front left, middle right and hind left touch down at phase 0. The
   * other three touch down half a stride later. The 0.5 duty factor is an
   * idealized handoff between tripods. Supply distinct effector IDs, positive
   * frequency in hertz and film seconds for `start` and optional `end`.
   * The `stride` clock holds its phase before `start` and from `end` onward.
   * The plan gives contact timing. The caller supplies any displayed poses.
   *
   * @param props The insect's three leg pairs and stride window.
   * @returns The prepared stride clock and its six footfalls.
   * @throws {Error} If frequency is nonpositive or end does not follow start.
   * @see {@link https://doi.org/10.1242/jeb.078139 | Wosnitza et al. on tripod coordination in Drosophila}
   */
  export function insectTripod(props: ITripod): IStrideResult {
    return prepareAlternatingStride(props);
  }

  /**
   * Time a spider's alternating tetrapod stride.
   *
   * The first and third right feet and second and fourth left feet touch down
   * at phase 0. Their partners touch down half a stride later. The idealized
   * groups each bear for half the stride. Supply distinct effector IDs and an
   * authored rate in hertz. The `stride` clock reads film seconds and holds at
   * the ends of its window. Use its footfalls to cue a separate spider rig.
   *
   * @param props The spider's four leg pairs and stride window.
   * @returns The prepared stride clock and its eight footfalls.
   * @throws {Error} If frequency is nonpositive or end does not follow start.
   * @see {@link https://doi.org/10.1242/jeb.128.1.427 | Shultz on terrestrial spider footfalls}
   */
  export function spiderTetrapod(props: ITetrapod): IStrideResult {
    return prepareAlternatingStride(props);
  }

  /**
   * Stage a centipede or millipede following its head along a path.
   *
   * Give one gait pair for each leg-bearing centipede segment and list each
   * millipede segment's pairs in order, including both pairs where the segment
   * carries four legs. Use unique effector IDs across the body. `stride.lag`
   * delays each pair ahead of the one behind by that fraction of a stride,
   * modulo a full turn. To cue the wave toward the tail, use a lag above 0.5
   * and below 1. The hindmost pair's nominal left touchdown defines phase 0.
   * `stride.opposition` delays the right side relative to the left and
   * defaults to 0.5 turns.
   * The gait and head progression are authored independently on the same
   * film clock. Footfalls are timing cues for a separate leg rig.
   *
   * `body.at(t)` places segment leading points in the world, with +Z along
   * each segment's chord toward the front. Give `head(t)` as a pure reader of
   * distance along the path in metres. On open paths it must stay between
   * the occupied span and the path length at every sample. Closed paths
   * wrap. The stride holds outside its window. The body keeps following the
   * supplied head reader.
   *
   * @param props The segments, prepared world path, head reader and stride.
   * @returns Both readers, or a refusal for the first invalid chain or gait
   *   input. The refusal's axis and correction come from its kernel.
   * @throws {Error} If frequency is nonpositive or end does not follow start.
   *   Body reads throw `RangeError` for inadmissible head distance, coincident
   *   chord endpoints or a nonfinite twist.
   * @see {@link AutoMovieEngineMotionChain.alongCurve} for span and twist.
   * @see {@link AutoMovieEngineMotionCycle.metachronal} for gait admission.
   * @see {@link https://doi.org/10.1242/jeb.244688 | Diaz et al. on direct and retrograde centipede stepping}
   */
  export function myriapodTravel(props: IMyriapodTravel): IMyriapodResult {
    const body: ReturnType<typeof AutoMovieEngineMotionChain.alongCurve> =
      AutoMovieEngineMotionChain.alongCurve({
        links: props.segments,
        path: props.path,
        head: props.head,
        twist: props.twist,
      });
    if (!body.success) return body;
    const stride: IStrideResult = prepareStride(props.stride, {
      ...props.stride,
      pairs: props.segments.flatMap(
        ({ pairs }: ISegment): readonly AutoMovieEngineMotionCycle.IMetachronalPair[] =>
          pairs,
      ),
    });
    if (!stride.success) return stride;
    return { success: true, value: { body: body.value, stride: stride.value } };
  }

  /**
   * Stage a mirrored wing stroke for an insect or butterfly.
   *
   * `flap` and `flapGlide` stroke in elevation. `flapGlide` pauses at the
   * positive extreme when its duty is below 1. `hover` sweeps horizontally.
   * `glide` holds the wings spread. Use one stroke per side for a butterfly
   * with forewings and hindwings moving together. Sample in seconds relative
   * to the first stroke extreme. Before time zero the wing pose holds that
   * extreme. Author body travel and rig binding separately.
   *
   * Supply mass in kilograms, full span in metres and total wing area in
   * square metres. Give peak-to-peak amplitude in degrees and an observed
   * frequency in hertz when available. The kernel's default frequency uses
   * Pennycuick's cruising-bird estimate.
   *
   * @param props The wing dimensions, stroke mode and timing.
   * @returns The prepared wing poses and beat reader, or the wing kernel's
   *   refusal and correction for size, frequency, amplitude or duty.
   * @see {@link AutoMovieEngineMotionWing.prepare} for admission and sampling.
   * @see {@link https://doi.org/10.1088/1748-3182/5/2/026003 | Tanaka and Shimoyama on simple flapping in swallowtails}
   * @see {@link https://pubmed.ncbi.nlm.nih.gov/24554578/ | Nabawy and Crowther on hovering insect flight}
   */
  export function insectWings(
    props: IWings,
  ): ReturnType<typeof AutoMovieEngineMotionWing.prepare> {
    return AutoMovieEngineMotionWing.prepare({
      ...props,
      duty: props.duty ?? 1,
    });
  }

  /**
   * Stage lateral undulation of a nematode with its head held at the origin.
   *
   * Give head-to-tail link lengths and wavelength in metres, winding in
   * degrees, frequency in hertz and optional entry phase in turns. A
   * positive frequency travels toward the tail. Zero winding holds a
   * straight body. Read the leading-point frames in the local XZ plane, with
   * +Z forward. Use a separate world placement for any head travel.
   *
   * @param props The body lengths and prescribed undulation.
   * @returns The prepared chain or the wave kernel's refusal and correction.
   * @see {@link AutoMovieEngineMotionChain.wave} for admission and sampling.
   * @see {@link https://doi.org/10.1073/pnas.1003016107 | Fang-Yen et al. on travelling body waves in nematodes}
   */
  export function wormUndulation(
    props: IWormUndulation,
  ): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
    return AutoMovieEngineMotionChain.wave({
      ...props,
      type: "serpenoid",
      plane: { x: 1, y: 0, z: 0 },
    });
  }
}

/** Use the same half-stride handoff for tripod and tetrapod groups. */
function prepareAlternatingStride(
  props:
    | AutoMovieMotionInvertebrate.ITripod
    | AutoMovieMotionInvertebrate.ITetrapod,
): AutoMovieMotionInvertebrate.IStrideResult {
  return prepareStride(props, {
    pairs: props.pairs,
    duty: 0.5,
    lag: 0.5,
    opposition: 0.5,
  });
}

/** Put prepared footfalls on the authored film clock. */
function prepareStride(
  stride: AutoMovieMotionInvertebrate.IStride,
  gait: AutoMovieEngineMotionCycle.IMetachronal,
): AutoMovieMotionInvertebrate.IStrideResult {
  const feet: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal(gait);
  if (!feet.success) return feet;
  return {
    success: true,
    value: AutoMovieEngineMotionCycle.prepareFromTime({
      start: stride.start,
      end: stride.end,
      frequency: stride.frequency,
      name: "stride",
      footfalls: feet.value,
    }),
  };
}
