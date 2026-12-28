import type {
  IAutoMovieExportError,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieFilmFrameClock,
  IAutoMoviePlaybackEntry,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import { captureExportProduction } from "./captureExportProduction";

/**
 * Verify each span independently so summing seconds cannot shift an integer cut.
 *
 * An entry may open before the last one ends, as a transition does, or after it.
 */
export function prepareExportProduction<State>(
  props: AutoMovieRenderExport.IProduction<State>,
): IAutoMovieResult<IAutoMovieExportSource, IAutoMovieExportError, null> {
  return prepare(props, statelessFilmClock());
}

function prepare<State>(
  props: AutoMovieRenderExport.IProduction<State>,
  clock: IAutoMovieFilmFrameClock,
): IAutoMovieResult<IAutoMovieExportSource, IAutoMovieExportError, null> {
  const { id, revision, timeline }: typeof props = props;
  const errors: IAutoMovieExportError[] = [];
  if (!id.length)
    reject("id", id, "A nonempty production identity", "identity");
  if (!revision.length)
    reject("revision", revision, "A pinned revision", "revision");
  let valid: boolean = true;
  for (const field of ["numerator", "denominator"] as const) {
    const term: number = props.frameRate[field];
    if (!Number.isSafeInteger(term) || term <= 0) {
      valid = false;
      reject("frameRate." + field, term, "A positive integral rate term");
    }
  }
  const rate: IAutoMovieProductionFrameRate | null = valid
    ? clock.rate([props.frameRate.numerator, props.frameRate.denominator]).value
    : null;
  if (valid && !rate)
    reject("frameRate", props.frameRate.numerator, "An admitted frame rate");
  function distinguishable(second: number, frame: number): boolean {
    if (!rate) return false;
    const before: number | null = clock.seconds(frame - 1, rate).value;
    const after: number | null = clock.seconds(frame + 1, rate).value;
    return before !== null &&
      after !== null &&
      second > before &&
      second < after;
  }
  // The frame of an opening that overlaps the last entry or leaves a gap. Each
  // entry before it added at most two roundings to its second.
  function openingFrame(second: number, added: number): number | null {
    if (!rate || second < 0) return null;
    if (second === 0) return 0;
    const frame: number | null = clock.frameCount(
      second,
      rate,
      "nearest",
    ).value;
    if (frame === null || !distinguishable(second, frame)) return null;
    const grid: number | null = clock.seconds(frame, rate).value;
    return grid !== null && Math.abs(grid - second) <= 2 * added * Number.EPSILON * second
      ? frame
      : null;
  }
  const entries: AutoMovieRenderExport.IEntry[] = [];
  let frames: number = 0;
  let seconds: number = 0;
  let opened: number = 0;
  if (!timeline.entries.length)
    reject("timeline.entries", 0, "At least one occurrence");
  for (let i: number = 0; i < timeline.entries.length; ++i) {
    const item: IAutoMoviePlaybackEntry = timeline.entries[i]!;
    const path: string = "timeline.entries[" + i + "].";
    const speed: number = item.playbackRate ?? 1;
    if (item.entry !== i)
      reject(path + "entry", item.entry, "The sequence index", "identity");
    if (!item.shot.length)
      reject(path + "shot", item.shot, "A named shot", "identity");
    let origin: number | null = frames;
    if (item.start < opened)
      reject(path + "start", item.start, "An opening no earlier than the last entry's");
    else if (item.start !== seconds) {
      origin = openingFrame(item.start, i + 1);
      if (rate && origin === null)
        reject(path + "start", item.start, "An opening on an output frame");
    } else if (rate && frames > 0 && entries.length === i
      && !distinguishable(item.start, frames))
      reject(path + "start", item.start, "An opening distinguishable from neighbouring output frames");
    if (item.offset < 0)
      reject(path + "offset", item.offset, "A nonnegative finite source opening");
    if (speed <= 0)
      reject(path + "playbackRate", speed, "A finite positive source rate");
    // Guard own source-endpoint arithmetic (`offset + speed * played`) against overflow.
    else if (
      item.offset >= 0 &&
      item.played > 0 &&
      item.offset + speed * item.played === Infinity
    )
      reject(path + "played", item.played, "A finite source endpoint");
    opened = item.start;
    const close: number = item.start + item.played;
    // Reject non-positive span or own output-endpoint arithmetic overflow (`start + played`).
    if (item.played <= 0 || close === Infinity || close <= item.start) {
      reject(
        path + "played",
        item.played,
        "A positive representable output span",
      );
      continue;
    }
    // The film ends where its last picture does, whichever entry shows it.
    seconds = Math.max(seconds, close);
    if (rate === null || origin === null) continue;
    const span: number | null = clock.frameCount(
      item.played,
      rate,
      "exact",
    ).value;
    const end: number = origin + (span ?? 0);
    if (
      span === null ||
      span < 1 ||
      !clock.boundary(end, rate.denominator).success
    ) {
      reject(
        path + "played",
        item.played,
        "An exact whole number of output frames",
      );
      continue;
    }
    entries.push(
      Object.freeze({
        entry: i,
        shot: item.shot,
        origin,
        end,
        outputStartSeconds: item.start,
        sourceStartSeconds: item.offset,
        rate: speed,
      }),
    );
    frames = Math.max(frames, end);
  }
  if (timeline.runtime !== seconds)
    reject("timeline.runtime", timeline.runtime, "The final cut's finite output endpoint");
  else if (rate && frames > 0 && entries.length === timeline.entries.length
    && !distinguishable(seconds, frames))
    reject("timeline.runtime", seconds, "A closing instant distinguishable from neighbouring output frames");
  if (errors.length || rate === null)
    return { success: false, value: null, errors };
  const pin: typeof props.acquire = props.acquire.bind(props);
  return {
    success: true,
    value: {
      acquire(
        request: IAutoMovieExportRequest,
      ): IAutoMovieExportSource.IGeneration | null {
        if (
          request.type !== "production" || request.production !== id || request.revision !== revision
        )
          return null;
        return captureExportProduction(request, pin, entries, rate, frames);
      },
    },
  };

  function reject(
    path: string,
    value: string | number,
    expected: string,
    kind: IAutoMovieExportError["kind"] = "interval",
  ): void {
    errors.push({
      domain: "export",
      kind,
      severity: "error",
      path,
      value,
      expected,
      reason: "The playback entry cannot identify one unambiguous output interval.",
      fix: "Bind the admitted timeline and its exact frame rate.",
    });
  }
}
