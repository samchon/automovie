import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/**
 * Cue tracks: the named instants for speech, music and staged actions, to sync
 * to and cut on (`AutoMovieMotionHumanPerformance.IInput.cues`).
 *
 * The screenplay and the score decide these instants; nothing here listens to
 * audio or guesses a stress. A track is a list of named film seconds, so a
 * production may also write one by hand for anything else that happens at a
 * known time.
 */
export namespace AutoMovieMotionHumanCue {
  /**
   * Emit one `section` cue per authored section, addressed by its zero-based
   * index. Sections may share an authored film second. With path distances, a
   * section responds at `from + distance / speed`.
   *
   * A stadium wave passes from section to section ([Farkas, Helbing and Vicsek,
   * 2002](https://doi.org/10.1038/419131a)). Commencement can cue several
   * sections together ([Penn's ceremony
   * instructions](https://commencement.upenn.edu/graduates)).
   *
   * @param wave The sections' film seconds or their distances, origin second
   *   and speed.
   * @returns A cue track ready for `AutoMovieMotionHumanPerformance` or the
   *   schedule resolver.
   * @throws {Error} If the list is empty, values are outside the documented
   *   ranges, or computed seconds fail to advance at distinct distances.
   */
  export function sectionWave(
    wave: IAutoMovieMotionHumanCue.ISectionWave,
  ): IAutoMovieScheduleCue[] {
    // An untagged wave predates the tag; the type gives each form the other's
    // fields as `never`, so `seconds` marks the seconds form.
    const metres: boolean = wave.times === undefined;
    let values: readonly number[];
    let origin: number = 0;
    let rate: number = 1;
    if (wave.times !== undefined) values = wave.times;
    else {
      if (wave.start < 0)
        throw new Error("A section wave needs a nonnegative origin second");
      if (wave.speed <= 0)
        throw new Error("A section wave needs a positive speed");
      values = wave.distances;
      origin = wave.start;
      rate = wave.speed;
    }
    if (values.length === 0)
      throw new Error("A section wave needs at least one section");

    const track: IAutoMovieScheduleCue[] = [];
    let previous: number = 0;
    let previousSecond: number = origin;
    for (let index: number = 0; index < values.length; ++index) {
      const value: number = values[index]!;
      if (value < 0)
        throw new Error(`Section ${index} needs a nonnegative value`);
      if (value < previous) throw new Error(`Section ${index} is out of order`);

      const at: number = metres ? origin + value / rate : value;
      if (value > previous && at <= previousSecond)
        throw new Error(`Section ${index} needs an advancing film second`);

      track.push({ name: "section", time: at });
      previous = value;
      previousSecond = at;
    }
    return track;
  }

  /**
   * A command track: for each order its preparatory word `${word}Caution` (when
   * it has one) and its word of execution `${word}`, in film order, as drill
   * gives a command in two parts (US Army TC 3-21.5: the preparatory command
   * and the command of execution). An action synced to a word with `latency:
   * "reaction"` is warned when its preparatory word is on the track. The words'
   * seconds are the screenplay's.
   *
   * @param orders The commands, in the order given.
   * @returns The track.
   * @throws {Error} When a caution is not positive, a preparatory word falls
   *   before the film, or one falls at or before an earlier command's word of
   *   execution, naming both words.
   */
  export function orders(
    orders: readonly IAutoMovieMotionHumanCue.IOrder[],
  ): IAutoMovieScheduleCue[] {
    const track: IOrdersTrackItem[] = [];
    const sorted: IAutoMovieMotionHumanCue.IOrder[] = [...orders].sort(
      (
        a: IAutoMovieMotionHumanCue.IOrder,
        b: IAutoMovieMotionHumanCue.IOrder,
      ): number => a.time - b.time,
    );
    sorted.forEach(
      (order: IAutoMovieMotionHumanCue.IOrder, i: number): void => {
        if (order.caution !== undefined) {
          if (order.caution <= 0)
            throw new Error(
              `The command ${order.word}'s preparatory word comes ${order.caution} s before it; a positive time is expected`,
            );
          const caution: number = order.time - order.caution;
          if (caution < 0)
            throw new Error(
              `The command ${order.word}'s preparatory word would fall at ${caution.toFixed(3)} s, before the film begins`,
            );
          const before: IAutoMovieMotionHumanCue.IOrder | undefined =
            sorted[i - 1];
          if (before !== undefined && caution <= before.time)
            throw new Error(
              `The command ${order.word}'s preparatory word at ${caution.toFixed(3)} s falls at or before the word of execution of ${before.word} at ${before.time.toFixed(3)} s`,
            );
          track.push({
            cue: { name: `${order.word}Caution`, time: caution },
            order: 2 * i,
          });
        }
        track.push({
          cue: { name: order.word, time: order.time },
          order: 2 * i + 1,
        });
      },
    );
    return track
      .sort((a, b) => a.cue.time - b.cue.time || a.order - b.order)
      .map((each) => each.cue);
  }

  /**
   * A cue track from published instants, read structurally from anything that
   * publishes them (an archetype ride's footfalls and gait changes), so a
   * rider, a squadron's riders or a dancer read a support's or a band's events
   * without this package importing what publishes them.
   *
   * @param source What publishes the instants.
   * @param names The labels to keep; every label when absent.
   * @returns The track, in time order, each instant under its label.
   */
  export function instants(
    source: IAutoMovieMotionHumanCue.IInstants,
    names?: readonly string[],
  ): IAutoMovieScheduleCue[] {
    return source.instants
      .filter(
        (i: IInstantsI): boolean =>
          names === undefined || names.includes(i.label),
      )
      .map((i: IInstantsI2, order: number) => ({
        cue: { name: i.label, seconds: i.seconds },
        order,
      }))
      .sort((a, b) => a.cue.seconds - b.cue.seconds || a.order - b.order)
      .map((each) => each.cue);
  }

  /**
   * Emit a beat track: a `beat` at every beat, and at the first beat of each
   * bar a `downbeat` at the same second, listed before that beat.
   *
   * Supply a positive tempo in beats per minute and a positive beat count. The
   * first film second defaults to 0 and the positive meter defaults to four
   * beats per bar. Read the sixth beat as `{ event: "beat", index: 5 }` and the
   * second bar's first beat as `{ event: "downbeat", index: 1 }`.
   *
   * @param beats The tempo, the first beat, the count and the meter.
   * @returns The track.
   * @throws {Error} When the tempo, count or meter is not positive, or the
   *   number of cues exceeds array capacity.
   */
  export function beats(
    beats: IAutoMovieMotionHumanCue.IBeats,
  ): IAutoMovieScheduleCue[] {
    const { bpm, count }: IAutoMovieMotionHumanCue.IBeats = beats;
    const from: number = beats.start ?? 0;
    const meter: number = beats.meter ?? 4;
    if (bpm <= 0) throw new Error("A beat track needs a positive tempo");
    if (count <= 0) throw new Error("A beat track's count must be positive");
    if (meter <= 0) throw new Error("A beat track's meter must be positive");
    if (count + Math.ceil(count / meter) > 2 ** 32 - 1)
      throw new Error("A beat track's cue count exceeds array capacity");

    const track: IAutoMovieScheduleCue[] = [];
    for (let i: number = 0; i < count; ++i) {
      const seconds: number = from + (i * 60) / bpm;
      if (i % meter === 0) track.push({ name: "downbeat", time: seconds });
      track.push({ name: "beat", time: seconds });
    }
    return track;
  }

  /**
   * A dialogue track: for each line `lineStart`, its `accent`s and
   * `phraseEnd`s, and `lineEnd`, in film order across the lines, so `{ event:
   * "accent", index: 3 }` is the fourth stressed syllable of the scene and `{
   * event: "lineEnd", index: 0 }` the end of the first line.
   *
   * @param lines The lines, in the order spoken.
   * @returns The track.
   * @throws {Error} When a line ends before it starts, or an accent or a phrase
   *   end lies outside its line.
   */
  export function dialogue(
    lines: readonly IAutoMovieMotionHumanCue.ILine[],
  ): IAutoMovieScheduleCue[] {
    return lines
      .flatMap(
        (
          line: IAutoMovieMotionHumanCue.ILine,
          index: number,
        ): IAutoMovieScheduleCue[] => {
          if (line.end < line.start)
            throw new Error(`Line ${index} ends before it starts`);
          function inside(
            name: string,
            list: readonly number[] = [],
          ): IAutoMovieScheduleCue[] {
            return list.map((seconds: number): IAutoMovieScheduleCue => {
              if (seconds < line.start || seconds > line.end)
                throw new Error(
                  `Line ${index} has ${name === "accent" ? "an accent" : "a phrase end"} at ${seconds} s, outside its ${line.start} to ${line.end} s`,
                );
              return { name, time: seconds };
            });
          }
          return [
            { name: "lineStart", time: line.start },
            ...inside("accent", line.accents),
            ...inside("phraseEnd", line.phrases),
            { name: "lineEnd", time: line.end },
          ];
        },
      )
      .map((cue, order) => ({ cue, order }))
      .sort((a, b) => a.cue.time - b.cue.time || a.order - b.order)
      .map((each) => each.cue);
  }
}

/*
 * The record of `IInstantsI2`'s site.
 */
type IInstantsI2 = { label: string; seconds: number };

/*
 * The record of `IInstantsI`'s site.
 */
type IInstantsI = { label: string };

/*
 * The record of `IOrdersTrackItem`'s site.
 */
type IOrdersTrackItem = { cue: IAutoMovieScheduleCue; order: number };
