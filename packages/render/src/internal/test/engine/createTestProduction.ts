import type {
  IAutoMovieFilmLayer,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceGap,
} from "@automovie/interface";

/**
 * A film of plays joined end to end, for what draws it.
 *
 * Entry number `n` has the id `play-<n>` unless it is a gap. Each play shows eight seconds of
 * a staging with one resting body, `ball`, from a camera 4 m before the origin with a 50 mm lens on
 * a 36 x 24 mm sensor. A transition begins at the cut and lasts into the outgoing shot, so the
 * incoming one starts at the cut and the outgoing one stays in the picture for the whole transition.
 *
 * It answers what the drawing of a film asks, and has no other member.
 */
export function createTestProduction(
  plays: readonly (IAutoMovieSequenceGap | createTestProduction.IPlay)[],
  rate: number | IAutoMovieProductionFrameRate = 24,
  id: string = "seq",
): IAutoMovieProductionReader {
  const fps: IAutoMovieProductionFrameRate =
    typeof rate === "number" ? { numerator: rate, denominator: 1 } : rate;
  const entries: IAutoMovieSequenceDisplay.IEntry[] = [];
  let end: number = 0;
  for (const [index, play] of plays.entries()) {
    const start: number = end;
    if ("type" in play) {
      end += play.frames * fps.denominator / fps.numerator;
      entries.push({
        type: "gap", entryId: play.id, start, end, activeStart: start, activeEnd: end,
        filler: play.filler, frames: play.frames, play: null,
      });
      continue;
    }
    const { shot, duration, start: from = 0, rate: speed = 1, dissolve, fade } = play;
    const tail: number = dissolve ?? fade ?? 0;
    end += duration / speed;
    const shown: number = duration + tail * speed;
    entries.push({
      type: "play", entryId: `play-${index}`, start, end, activeStart: start, activeEnd: end + tail, filler: null,
      play: {
        shotId: shot, playbackRate: speed, played: end + tail - start,
        central: { start: from, end: from + duration, duration }, trim: { start: from, end: from + shown, duration: shown },
        transition: tail === 0 ? null : { kind: fade === undefined ? "crossDissolve" : "fade", inOffset: 0, outOffset: tail },
      },
    });
  }
  const duration: number = end;

  const reader: Omit<IAutoMovieProductionReader, "frame" | "present" | "batch" | "layer" | "read"> &
    { readonly read: (second: number) => ReturnType<IAutoMovieProductionReader["plan"]> } = {
    type: "production", sequenceId: id, rate: fps, duration, continuity: [], cuts: [],
    layout: { id, name: null, rate: fps, duration, entries },
    entryIndex: (entryId) => {
      const index: number = entries.findIndex((entry): boolean => entry.entryId === entryId);
      return index < 0 ? undefined : index;
    },
    playId: (index, shot) => {
      const entry: IAutoMovieSequenceDisplay.IEntry | undefined = entries[index];
      return entry?.play && (shot === undefined || entry.play.shotId === shot) ? entry.entryId : undefined;
    },
    read: (second) => plan(second),
    plan,
    layerTime: (entryId, second) => {
      const at: ReturnType<IAutoMovieProductionReader["layerClock"]> = clock(entryId, second);
      return at.success ? { success: true, value: at.value.shotSecond } : at;
    },
    layerClock: clock,
    layerCamera: (entryId, second) => {
      const at: ReturnType<IAutoMovieProductionReader["layerClock"]> = clock(entryId, second);
      return at.success ? { success: true, value: structuredClone(CAMERA) } : at;
    },
    layerStaged: (entryId, second) => {
      const at: ReturnType<IAutoMovieProductionReader["layerClock"]> = clock(entryId, second);
      return at.success ? { success: true, value: {
        motion: STAGED.motion,
        sample: {
          second: at.value.filmSecond, side: "right", relations: new Int32Array(0),
          bodies: [{
            type: "present", frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: new Float64Array(0),
            velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
          }],
        },
      } } : at;
    },
    staging: (entryId) => played(entryId) ? { success: true, value: STAGED } : refuse(entryId),
    stagingLoads: (entryId) => played(entryId) ? { success: true, value: [] } : refuse(entryId),
    project: (entryId, interval) => {
      const entry: IPlayed | undefined = played(entryId);
      if (!entry) return refuse(entryId);
      const last: number = secondOf(entry, entry.activeEnd);
      const source: { readonly start: number; readonly end: number } = {
        start: Math.max(secondOf(entry, entry.activeStart), interval.start), end: Math.min(last, interval.end),
      };
      if (source.start >= source.end) return { success: true, value: null };
      const { play: { central, playbackRate }, start } = entry;
      return { success: true, value: {
        start: start + (source.start - central.start) / playbackRate,
        end: start + (source.end - central.start) / playbackRate,
        source, endInclusive: entry.end === duration && source.end === last,
      } };
    },
  };
  return reader as unknown as IAutoMovieProductionReader;

  function played(entryId: string): IPlayed | undefined {
    return entries.find((entry): entry is IPlayed => entry.type === "play" && entry.entryId === entryId);
  }

  function clock(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layerClock"]> {
    const entry: IPlayed | undefined = played(entryId);
    if (!entry) return refuse(entryId);
    const shotSecond: number = secondOf(entry, Math.min(entry.activeEnd, Math.max(entry.activeStart, second)));
    return { success: true, value: { shotSecond, filmSecond: shotSecond } };
  }

  function plan(
    second: number, side?: "left" | "right",
  ): ReturnType<IAutoMovieProductionReader["plan"]> {
    const left: boolean = side === "left";
    const active: IAutoMovieSequenceDisplay.IEntry[] = entries.filter(({ activeStart, activeEnd }) =>
      left ? activeStart < second && second <= activeEnd : activeStart <= second && second < activeEnd);
    const [first, next] = active;
    if (!first) return refuse(String(second));
    const [out, into] = active.map((entry): IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock> | null =>
      entry.type === "play" ? {
        type: "play", entryId: entry.entryId, view: { shotId: entry.play.shotId, shotSecond: secondOf(entry, second) },
      } : null);
    if (!out) return { success: true, value: {
      productionSecond: second, live: null, shown: null,
      picture: { type: "gap", entryId: first.entryId, filler: first.filler! },
    } };
    if (!next || !into) return { success: true, value: {
      productionSecond: second, live: first.entryId, shown: first.entryId, picture: out,
    } };
    const { kind, outOffset } = first.play!.transition!;
    const progress: number = (second - next.activeStart) / outOffset;
    const weights: readonly [number, number] = kind === "fade"
      ? [Math.max(0, 1 - 2 * progress), Math.max(0, 2 * progress - 1)]
      : [1 - progress, progress];
    const live: string = second > first.end || (second === first.end && !left) ? next.entryId : first.entryId;
    return { success: true, value: {
      productionSecond: second, live,
      shown: weights[0] > weights[1] ? first.entryId : weights[1] > weights[0] ? next.entryId : live,
      picture: { type: "blend", kind, outgoing: out, incoming: into, weights },
    } };
  }
}
export namespace createTestProduction {
  /** One play. */
  export interface IPlay {
    readonly shot: string;

    /** Seconds of the shot that lie between the cuts. */
    readonly duration: number;

    /** Where in the shot the play begins, seconds. */
    readonly start?: number;

    /** Seconds of the shot in one second of the film. */
    readonly rate?: number;

    /** Seconds of the dissolve into the next play. */
    readonly dissolve?: number;

    /** Seconds of the fade into the next play. */
    readonly fade?: number;
  }
}

type IPlayed = Extract<IAutoMovieSequenceDisplay.IEntry, { readonly type: "play" }>;

function secondOf({ start, play: { central, playbackRate } }: IPlayed, second: number): number {
  return central.start + (second - start) * playbackRate;
}

function refuse(value: string): Extract<IAutoMovieResult<never, IFinding, null>, { readonly success: false }> {
  return { success: false, value: null, errors: [{
    domain: "compiler", producer: "film.layer", severity: "error", kind: "edit", path: "$.entryId", value,
    segments: ["entryId"], sources: [], iterations: [],
    expected: "A play or a second of this film.", reason: `The film has nothing at "${value}".`, fix: "Name what the film has.",
  }] };
}

type IFinding = Extract<ReturnType<IAutoMovieProductionReader["project"]>, { readonly success: false }>["errors"][number];

/** 50 mm on 36 x 24 mm: at the near plane of 0.1 m, half of the picture is 0.1 x 18 / 50 by 0.1 x 12 / 50 m. */
const CAMERA: Extract<ReturnType<IAutoMovieProductionReader["layerCamera"]>, { readonly success: true }>["value"] = {
  camera: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  projection: { left: -0.036, right: 0.036, bottom: -0.024, top: 0.024, near: 0.1, far: 100 },
};

const STAGED = {
  motion: {
    staging: "trial", interval: { start: 0, end: 8 }, events: [], relations: [],
    bodies: [{ id: "ball", rig: { links: [{ id: "ball" }] } }],
  },
  report: { asked: [], statements: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [] },
} as unknown as Extract<ReturnType<IAutoMovieProductionReader["staging"]>, { readonly success: true }>["value"];
