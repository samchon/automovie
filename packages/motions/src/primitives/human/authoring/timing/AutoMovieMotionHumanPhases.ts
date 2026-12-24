import type {
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeat,
  IAutoMovieMotionHumanSequenceTiming,
} from "@automovie/interface";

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
    return {
      type: "sequence",
      props: {
        phases: [
          { name: "ready", length: spec.delay ?? 0, still: true, event: false },
          { name: "strokeStart", length: 0 },
          { name: "approach", length: spec.approach },
          { name: "stroke", length: 0 },
          { name: "contact", length: spec.hold ?? 0, still: true },
          { name: "strokeEnd", length: 0 },
          { name: "relax", length: 0 },
          { name: "release", length: spec.release ?? spec.approach },
        ],
        ...(spec.manner === undefined ? {} : { manner: spec.manner }),
        ...(spec.names === undefined ? {} : { names: spec.names }),
      },
    };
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
   * Declare repeated legs with numbered events and the keys reached on them.
   *
   * Each arrival may hold its value until the next departure. Numbered events
   * follow Godot's `Animation::track_get_key_indices_in_range` looped key
   * ranges (`7c97c297`, `scene/resources/animation.cpp`).
   *
   * @param props The bookends, the legs and their count.
   * @returns The timing to declare and the keys on it.
   * @todo Waits for a declaration repeated n times or on each cue as data. Then the
   *   legs are stated once and numbered by the compiler.
   */
  export function repeat<Value>(
    props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
  ): IAutoMovieMotionHumanPhases.IRepeatedTiming<Value> {
    type Leg = IAutoMovieMotionHumanPhases.IRepeatedStep<Value> & { hold: number };
    const legs: Leg[] = [];
    for (let index = 1; index <= props.count; ++index)
      for (const step of props.steps)
        legs.push({
          ...step,
          leave: step.leave + index,
          arrive: step.arrive + index,
          hold: step.seconds === 0 ? (props.hold ?? step.hold ?? 0) : (step.hold ?? 0),
        });
    const end: IAutoMovieMotionHumanPhases.IPhase =
      typeof props.end === "string"
        ? { name: props.end, length: 0 }
        : props.end;
    const keys: IAutoMovieMotionHumanPhases.IRepeatedKey<Value>[] = [];
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [props.enter];
    if (props.first !== undefined && legs[0])
      keys.push({ time: legs[0].leave, value: props.first });
    for (const [index, leg] of legs.entries()) {
      phases.push(
        {
          name: leg.leave,
          length: leg.seconds,
          ...(leg.fixed === undefined ? {} : { fixed: leg.fixed }),
        },
        { name: leg.arrive, length: leg.hold, still: true },
      );
      if (leg.seconds !== 0 || keys.length === 0)
        keys.push({ time: leg.arrive, value: leg.key });
      if (leg.hold !== 0)
        keys.push({ time: legs[index + 1]?.leave ?? props.release?.name ?? end.name, value: leg.key });
    }
    if (props.release) {
      phases.push(props.release);
      if (props.last !== undefined)
        keys.push({ time: end.name, value: props.last });
    }
    phases.push(end);
    return {
      timing: sequenceResult({
        phases,
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      }),
      keys,
    };
  }

  /**
   * Declare a phase as long as an operation takes, or a span between two of its
   * events.
   *
   * It takes every operation whose seconds the compiler finds, so an operation of
   * the production's own needs no measuring function. The named ones, such as
   * `AutoMovieMotionHumanBase.measureRise`, call it.
   *
   * @param operation The operation; compose the same object.
   * @param span The events the phase runs between; the whole operation when absent.
   * @returns The phase's length.
   */
  export function lengthOf(
    operation: IAutoMovieMotionHumanOperationLength["operation"],
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * A pause from the production's own timing vocabulary, in seconds.
   *
   * @param name One of the words of the table.
   * @param seconds The production's words, any number of them, with their seconds.
   * @returns The seconds of the word.
   */
  export function pause<Words extends Readonly<Record<string, number>>>(
    name: keyof Words & string,
    seconds: Words,
  ): Words[keyof Words & string] {
    return seconds[name];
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
   * @todo Waits for a declaration repeated n times or on each cue as data. Then one
   *   lead-in and one beat are stated for the whole track.
   */
  export function beatSequence(
    props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
  ): IAutoMovieMotionHumanPhases.IBeatSequenceTiming {
    const beat: Omit<IAutoMovieMotionHumanPhasesBeat, "index"> = {
      type: "beat",
      source: props.source ?? {
        type: "tempo",
        bpm: props.bpm,
        offset: "interval",
      },
      count: props.count,
    };
    const windows: readonly IAutoMovieMotionHumanPhases.IBeatWindow[] = Array.from(
      { length: props.count },
      (_, index: number): IAutoMovieMotionHumanPhases.IBeatWindow => ({
        leave: `lift${index + 1}`,
        time: `beat${index + 1}`,
      }),
    );
    const last: string = `beat${props.count}`;
    return {
      timing: {
        type: "sequence",
        props: {
          phases: [
            ...windows.flatMap(
              (
                window: IAutoMovieMotionHumanPhases.IBeatWindow,
                index: number,
              ): IAutoMovieMotionHumanPhases.IPhase[] => [
                {
                  name: windows[index - 1]?.time ?? "ready",
                  length: { ...beat, index, lead: props.lead },
                  event: index !== 0,
                },
                { name: window.leave, length: { ...beat, index }, event: false },
              ],
            ),
            {
              name: last,
              length: { ...beat, index: props.count, closing: props.bpm },
              fixed: true,
            },
          ],
          ...(props.finish === undefined
            ? {}
            : { names: { [last]: props.finish } }),
        },
      },
      windows,
    };
  }
}
