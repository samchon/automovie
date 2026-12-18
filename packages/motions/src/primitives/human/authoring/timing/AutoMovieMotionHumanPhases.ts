import type {
  AutoMovieMotionHumanTimingPause,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieMotionHumanSequenceTiming,
  IAutoMovieMotionPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareHumanBeatSequence } from "../../../../internal/beat-clock/declareHumanBeatSequence";
import { prepareHumanBeatClock } from "../../../../internal/beat-clock/prepareHumanBeatClock";
import { prepareHumanBeatSequence } from "../../../../internal/beat-clock/prepareHumanBeatSequence";
import { declareHumanReachPhases } from "../../../../internal/phase-clock/declareHumanReachPhases";
import { declareRepeatedHumanPhases } from "../../../../internal/phase-clock/declareRepeatedHumanPhases";
import { fitHumanPhaseDuration } from "../../../../internal/phase-clock/fitHumanPhaseDuration";
import { partitionHumanPhaseDuration } from "../../../../internal/phase-clock/partitionHumanPhaseDuration";
import { prepareAuthoredHumanPhase } from "../../../../internal/phase-clock/prepareAuthoredHumanPhase";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../../../internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanPhaseProgress } from "../../../../internal/phase-clock/prepareHumanPhaseProgress";
import { preparePacedHumanPhases } from "../../../../internal/motion-compiler/timing/preparePacedHumanPhases";
import { readHumanPhasePause } from "../../../../internal/phase-clock/readHumanPhasePause";
import { readHumanPhaseSpan } from "../../../../internal/phase-clock/readHumanPhaseSpan";
import { repeatHumanPhases } from "../../../../internal/phase-clock/repeatHumanPhases";

/**
 * Times a person's action: lays out its phases on one clock, so every part of
 * the body, a held prop and a partner move on the same named instants.
 *
 * Declare the timing for a composition with `of(spec)` or
 * `sequenceResult(props)`, and name its instants, never seconds, in every
 * operand. Or prepare the clock now with `of(context, spec)` or
 * `sequenceResult(context, props)` and read it through its members: `time`
 * for an instant's second, `ratio` for minimum-jerk progress between two
 * instants, `influence` for a modifier's weight window, and `shape` for a
 * value keyed at instants. Use `of` for one reach to a contact and back, and
 * `sequenceResult` for any other shape.
 *
 * A phase's length may be seconds, a movement the performer times (aimed or in
 * free space), a length scaled by the body, a skill range, the time another
 * operation takes, a span of another entity's cycle, a beat, or the second the
 * phase must end at. The performer's manner scales the moving phases by its
 * tempo and the `still` ones by its hold factor. A fixed, cycle, beat or
 * pinned phase keeps its length. The same seed gives the same phases.
 * Progress between instants, an influence's ramps and a shape's spans are
 * minimum-jerk (Flash and Hogan 1985).
 *
 * @example
 *   const timing: IAutoMovieMotionHumanSequenceTiming<
 *     IAutoMovieMotionHumanPhases.ReachPhase
 *   > = AutoMovieMotionHumanPhases.of({
 *     approach: { type: "transport", reach: 0.4 },
 *     hold: 0.5,
 *   });
 *
 * @example
 *   const prepared: IAutoMovieResult<
 *     IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanPhases.Instant>,
 *     IAutoMovieMotionError,
 *     null
 *   > = AutoMovieMotionHumanPhases.of(context, {
 *     approach: { type: "transport", reach: 0.4 },
 *     hold: 0.5,
 *   });
 *   if (!prepared.success) return prepared;
 *   const contact: number = prepared.value.time("contact");
 */
export namespace AutoMovieMotionHumanPhases {
  /**
   * Declare one reach to a contact and back: an optional wait, the approach, a
   * hold and the release.
   *
   * The instants are `start`, `approach`, `contact`, `release` and `end`. The
   * phrase's `strokeStart`, `stroke`, `strokeEnd` and `relax` stand beside
   * them, so a partner or a cut may name either.
   *
   * @param spec The phases and the names they add.
   * @returns The timing to declare.
   */
  export function of<Alias extends string = never>(
    spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
  ): IAutoMovieMotionHumanSequenceTiming<
    IAutoMovieMotionHumanPhases.ReachPhase,
    Alias
  >;

  /**
   * Lays out one reach to a contact and back on one clock now: an optional
   * wait, the approach, a hold and the release.
   *
   * The release takes the approach's length when absent; the wait and the
   * hold are none when absent. The instants are `start`, `approach`,
   * `contact`, `release` and `end`, the clock phrase's `strokeStart`, `stroke`
   * and `strokeEnd` by their other names; each of `names` is one more name for
   * its instant and one more event.
   *
   * @param context The action's context, whose performer, manner draws and
   *   tempo time the moving phases.
   * @param spec The phases.
   * @returns The phases or the findings for a negative length
   *   (axis `spec.<phase>`), a scaled `duration` below zero or `reference` at
   *   or below zero (axis `spec.<phase>.<field>`), when every length is 0
   *   (axis `spec`), on a name that repeats an instant (axis
   *   `spec.names.<instant>`), or on a cycle span that does not close after it
   *   opens (axis `spec.<phase>.end`); `participant` on a cycle span whose
   *   entity or cycle the context cannot read, or whose cycle stops first.
   */
  export function of<Alias extends string = never>(
    context: IAutoMovieMotionHumanActionContext,
    spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanPhases.Instant | Alias>,
    IAutoMovieMotionError,
    null
  >;

  export function of<Alias extends string = never>(
    ...args:
      | [spec: IAutoMovieMotionHumanPhases.ISpec<Alias>]
      | [
          context: IAutoMovieMotionHumanActionContext,
          spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
        ]
  ):
    | IAutoMovieMotionHumanSequenceTiming<
        IAutoMovieMotionHumanPhases.ReachPhase,
        Alias
      >
    | IAutoMovieResult<
        IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanPhases.Instant | Alias>,
        IAutoMovieMotionError,
        null
      > {
    return args.length === 1
      ? declareHumanReachPhases<Alias>(args[0])
      : prepareAuthoredHumanPhase<Alias>(args[0], args[1]);
  }

  /**
   * Declare named phases in order, for an action whose shape is not a single
   * reach (a climb's rungs, a throw's wind-up, stride and release).
   *
   * Each name marks its phase's opening. `start` opens the first phase and
   * `end` closes the last. Mark a first phase `event: false` so it does not
   * repeat `start` as an event.
   *
   * @param props The phases in order, the manner and the names they add.
   * @returns The timing to declare.
   */
  export function sequenceResult<
    Name extends string,
    Alias extends string = never,
  >(
    props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
  ): IAutoMovieMotionHumanSequenceTiming<Name, Alias>;

  /**
   * Lays out named phases in order on one clock now.
   *
   * For a single phase named `hold`, use `start: "hold", end: "end"`. Each
   * phase name marks its opening; `start` opens the first and `end` closes the
   * last, so the instants are the running sum of the lengths. The manner
   * scales the moving phases by its tempo and the `still` phases by its hold
   * factor; a `fixed` phase keeps its seconds.
   *
   * @param context The action's context, whose performer, manner draws and
   *   tempo time the moving phases.
   * @param props The phases in order.
   * @returns The phases, whose instants are the given names, `start`, `end`
   *   and the added names. Failure carries no clock. A `parameter` finding
   *   identifies a repeated or reserved name (axis `phases[i].name`), a
   *   negative length (axis `phases[i].length`), phases of no length at all
   *   (axis `phases`), a name that repeats an instant (axis
   *   `names.<instant>`), a cycle span that does not close after it opens, or
   *   a phase pinned to end before it opens; `participant` on a cycle span
   *   whose entity or cycle the context cannot read.
   */
  export function sequenceResult<
    Name extends string,
    Alias extends string = never,
  >(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias>,
    IAutoMovieMotionError,
    null
  >;

  export function sequenceResult<
    Name extends string,
    Alias extends string = never,
  >(
    ...args:
      | [props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
        ]
  ):
    | IAutoMovieMotionHumanSequenceTiming<Name, Alias>
    | IAutoMovieResult<
        IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias>,
        IAutoMovieMotionError,
        null
      > {
    return args.length === 1
      ? { type: "sequence", props: args[0] }
      : prepareAuthoredHumanPhaseSequenceResult<Name, Alias>(args[0], args[1]);
  }

  /**
   * Split a measured duration into authored shares before laying out phases.
   *
   * Shares are independent and may overlap or extend beyond the duration.
   * Each resulting phase still takes its own fixed, moving or holding timing.
   */
  export function partition<const Shares extends readonly number[]>(
    duration: number,
    shares: Shares,
  ): { -readonly [Index in keyof Shares]: number } {
    return partitionHumanPhaseDuration<Shares>(duration, shares);
  }

  /**
   * Allocate an opening inside the total and retain at least the minimum tail.
   *
   * An opening that exhausts the total is clipped. A positive minimum can
   * extend the tail beyond the nominal total, such as a mandatory rest. The
   * clipping follows OpenTimelineIO `TimeRange::clamped` (`363d71e`,
   * `src/opentime/timeRange.h`).
   */
  export function fit(
    total: number,
    opening: number,
    minimum: number | undefined = undefined,
  ): IAutoMovieMotionHumanPhases.IFittedDuration {
    return fitHumanPhaseDuration(total, opening, minimum);
  }

  /**
   * Prepare moving phases at the pace the hands can follow. For a standalone
   * action this uses the same dynamic scaling (Hollerbach 1984) as placement.
   * Placement itself owns the retries when it supplies a handover.
   *
   * @param context The action to prepare.
   * @param prepare Build the action using the entered context. Its second
   *   argument scales a nominal movement in seconds by the action tempo.
   *   Use the result as a fixed length so no manner scales it again.
   * @returns The preparation or its refusal.
   */
  export function preparePaced<P extends object, Motion, Fallback>(
    context: IAutoMovieMotionHumanActionContext<P>,
    prepare: (
      entered: IAutoMovieMotionHumanActionContext<P>,
      scale: (seconds: number) => number,
    ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
  ): IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null> {
    return preparePacedHumanPhases(context, prepare);
  }

  /** Read the elapsed seconds between two named clock instants. */
  export function span<Instant extends string>(
    phases: IAutoMovieMotionPhases<Instant>,
    start: NoInfer<Instant>,
    end: NoInfer<Instant>,
  ): number {
    return readHumanPhaseSpan<Instant>(phases, start, end);
  }

  /**
   * Declare repeated legs with numbered events and the keys reached on them.
   *
   * Each arrival may hold its value until the next departure. Numbered events
   * follow Godot's `Animation::track_get_key_indices_in_range` looped key
   * ranges (`7c97c297`, `scene/resources/animation.cpp`).
   *
   * @param props The bookends, the legs and their count.
   * @returns The timing to declare and the keys on it.
   */
  export function repeat<Value>(
    props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
  ): IAutoMovieMotionHumanPhases.IRepeatedTiming<Value>;

  /**
   * Prepare numbered events and advancing keys for repeated authored legs now.
   *
   * Each arrival can hold its value until the next departure. Keys that do
   * not advance beyond the preceding authored key are excluded after timing.
   *
   * @param context The action's context, which times the legs.
   * @param props The bookends, the legs and their count.
   * @returns The clock and its keys, or a `parameter` finding on a count that
   *   is no whole number of at least 1, a negative hold or the sequence's own
   *   findings.
   */
  export function repeat<Value>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPhases.IRepeated<Value>,
    IAutoMovieMotionError,
    null
  >;

  export function repeat<Value>(
    ...args:
      | [props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
        ]
  ):
    | IAutoMovieMotionHumanPhases.IRepeatedTiming<Value>
    | IAutoMovieResult<
        IAutoMovieMotionHumanPhases.IRepeated<Value>,
        IAutoMovieMotionError,
        null
      > {
    return args.length === 1
      ? declareRepeatedHumanPhases<Value>(args[0])
      : repeatHumanPhases<Value>(args[0], args[1]);
  }

  /**
   * The seconds of a named pause, for a hold or a short phase.
   *
   * `none` takes no time, `brief` an interrupt's smooth blend, `beat` one swing
   * of a wave and `long` a held pose.
   *
   * @param name The pause's name.
   * @returns Its seconds.
   */
  export function pause(name: AutoMovieMotionHumanTimingPause): number {
    return readHumanPhasePause(name);
  }

  /**
   * Progress through a span of a scalar other than time: 0 at `from`, 1 at
   * `to`, held beyond both, and minimum-jerk (Flash and Hogan 1985) or linear
   * between. A shape driven by an angle or a distance reads it as phases read
   * a share of time, and the span may run either way.
   *
   * @param props The span's two ends and the profile.
   * @returns A reader of progress in [0, 1], or a finding on `to` when the
   *   ends coincide.
   */
  export function prepareProgress(
    props: Omit<IAutoMovieMotionHumanPhases.IProgress, "value">,
  ): IAutoMovieResult<(value: number) => number, IAutoMovieMotionError, null> {
    return prepareHumanPhaseProgress(props);
  }

  /**
   * Prepare beat, bar and accent times from a tempo or cue track.
   *
   * At a fixed tempo, beat `k` from zero falls at `offset + k * (60 / bpm)`.
   * A cue source reads the first `count` matching events in track order and
   * subtracts the action's film offset. `exact` (default) retains these
   * times; `regularized` spaces beats evenly between the first and last
   * selected cues. The first beat opens a bar. Accent positions are one-based
   * within a bar.
   *
   * Modeled on Tone.js `b48d299`, `Tone/core/clock/Transport.ts`.
   *
   * @param context The action's film offset and cue-track reader.
   * @param props The source, meter, accents and count.
   * @returns Beat, bar and accent times in action seconds, and consecutive
   *   spans; `parameter` for a nonpositive tempo, an invalid count, meter or
   *   accent, or a nonpositive beat interval; `participant` for a missing
   *   cue track or no matching cues from the start.
   */
  export function beats(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IBeats,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPhasesBeats,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPhasesBeats | null
  > {
    return prepareHumanBeatClock(context, props);
  }

  /**
   * Declare a lead-in before each beat and a hold after the last one.
   *
   * The lead-ins name `lift1`, `lift2` and so on, and the beats `beat1`,
   * `beat2` and so on. Beats keep their seconds under any manner. The last
   * interval sets the closing hold, or the given tempo when there is one beat.
   *
   * @param props The beat source, the count and the share of each lead-in.
   * @returns The timing to declare and its beat windows.
   */
  export function beatSequence(
    props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
  ): IAutoMovieMotionHumanPhases.IBeatSequenceTiming;

  /**
   * Place a fixed lead-in before each beat and a hold after the last one now.
   *
   * The first beat needs a positive lead from the action start. The last
   * interval sets the tail length, or the given BPM when there is one beat.
   * Action tempo and manner leave their seconds fixed.
   *
   * @param context The action's film offset and cue-track reader.
   * @param props The beat source, the count and the share of each lead-in.
   * @returns The clock and its beat windows, or the clock's findings and a
   *   `parameter` finding on a first beat at the start or a lead outside
   *   [0, 1].
   */
  export function beatSequence(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPhases.IBeatSequence,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPhases.IBeatSequence | null
  >;

  export function beatSequence(
    ...args:
      | [props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
        ]
  ):
    | IAutoMovieMotionHumanPhases.IBeatSequenceTiming
    | IAutoMovieResult<
        IAutoMovieMotionHumanPhases.IBeatSequence,
        IAutoMovieMotionError,
        IAutoMovieMotionHumanPhases.IBeatSequence | null
      > {
    return args.length === 1
      ? declareHumanBeatSequence(args[0])
      : prepareHumanBeatSequence(args[0], args[1]);
  }
}
