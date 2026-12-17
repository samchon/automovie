import type {
  AutoMovieMotionHumanTimingPause,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSequenceTiming,
} from "@automovie/interface";

import { declareHumanBeatSequence } from "../../../../internal/beat-clock/declareHumanBeatSequence";
import { declareHumanReachPhases } from "../../../../internal/phase-clock/declareHumanReachPhases";
import { declareRepeatedHumanPhases } from "../../../../internal/phase-clock/declareRepeatedHumanPhases";
import { fitHumanPhaseDuration } from "../../../../internal/phase-clock/fitHumanPhaseDuration";
import { partitionHumanPhaseDuration } from "../../../../internal/phase-clock/partitionHumanPhaseDuration";
import { readHumanPhasePause } from "../../../../internal/phase-clock/readHumanPhasePause";

/**
 * Declares the phases of a person's action, so every part of the body, a held
 * prop and a partner move on the same named instants.
 *
 * Give the returned timing to a composition, and name its instants, never
 * seconds, in every operand. Use `of` for one reach to a contact and back, and
 * `sequenceResult` for any other shape.
 *
 * A phase's length may be seconds, a movement the performer times (aimed or in
 * free space), a length scaled by the body, a skill range, a span of another
 * entity's cycle, a beat, a stroke at its pace, or the second the phase must
 * end at. The performer's manner scales the moving phases by its tempo and the
 * `still` ones by its hold factor. A fixed, cycle, beat or pinned phase keeps
 * its length.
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
   * Split a stated duration into authored shares before declaring phases.
   *
   * Shares are independent and may overlap or extend beyond the duration.
   *
   * @param duration The duration in seconds.
   * @param shares The shares of it.
   * @returns The seconds of each share.
   */
  export function partition<const Shares extends readonly number[]>(
    duration: number,
    shares: Shares,
  ): { -readonly [Index in keyof Shares]: number } {
    return partitionHumanPhaseDuration<Shares>(duration, shares);
  }

  /**
   * Allocate an opening inside a stated total and keep at least the minimum
   * tail.
   *
   * The total clips an opening that exhausts it, after OpenTimelineIO
   * `TimeRange::clamped` (`363d71e`, `src/opentime/timeRange.h`).
   *
   * @param total The total in seconds.
   * @param opening The opening asked for, in seconds.
   * @param minimum The least tail in seconds, which may extend the total.
   * @returns The opening and the tail.
   */
  export function fit(
    total: number,
    opening: number,
    minimum: number | undefined = undefined,
  ): IAutoMovieMotionHumanPhases.IFittedDuration {
    return fitHumanPhaseDuration(total, opening, minimum);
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
  ): IAutoMovieMotionHumanPhases.IRepeated<Value> {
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
  ): IAutoMovieMotionHumanPhases.IBeatSequence {
    return declareHumanBeatSequence(props);
  }
}
