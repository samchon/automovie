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
import { AutoMovieMotionTimingCompiler } from "../../../../compiler/AutoMovieMotionTimingCompiler";
import { declareHumanReachPhases } from "../../../../internal/phase-clock/declareHumanReachPhases";
import { declareRepeatedHumanPhases } from "../../../../internal/phase-clock/declareRepeatedHumanPhases";
import { fitHumanPhaseDuration } from "../../../../internal/phase-clock/fitHumanPhaseDuration";
import { partitionHumanPhaseDuration } from "../../../../internal/phase-clock/partitionHumanPhaseDuration";
import { readHumanPhasePause } from "../../../../internal/phase-clock/readHumanPhasePause";
import { readHumanPhaseSpan } from "../../../../internal/phase-clock/readHumanPhaseSpan";

/**
 * Times a person's action: lays out its phases on one clock, so every part of
 * the body, a held prop and a partner move on the same named instants.
 *
 * Declare the timing for a composition with `of(spec)` or
 * `sequenceResult(props)`, and name its instants, never seconds, in every
 * operand. The compiler lays the clock out when it prepares the action. Use
 * `of` for one reach to a contact and back, and `sequenceResult` for any
 * other shape.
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
  > {
    return declareHumanReachPhases<Alias>(spec);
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
  ): IAutoMovieMotionHumanSequenceTiming<Name, Alias> {
    return { type: "sequence", props };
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
    return AutoMovieMotionTimingCompiler.paced(prepare)(context);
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
  ): IAutoMovieMotionHumanPhases.IRepeatedTiming<Value> {
    return declareRepeatedHumanPhases<Value>(props);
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
    return AutoMovieMotionTimingCompiler.progress(props);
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
    return AutoMovieMotionTimingCompiler.beats(props)(context);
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
  ): IAutoMovieMotionHumanPhases.IBeatSequenceTiming {
    return declareHumanBeatSequence(props);
  }
}
