import { AutoMovieCompiler } from "@automovie/compiler";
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
import { captureExportProduction } from "./captureExportProduction";

/** Verify each span independently so summing seconds cannot shift an integer cut. */
export function prepareExportProduction<State>(
  props: AutoMovieRenderExport.IProduction<State>,
): IAutoMovieResult<IAutoMovieExportSource, IAutoMovieExportError, null> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return prepare(props, compiler.film.clock);
  } finally {
    compiler.close();
  }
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
  if (valid && !rate) reject("frameRate", props.frameRate.numerator, "An admitted frame rate");
  function distinguishable(second: number, frame: number): boolean {
    if (!rate) return false;
    const before: number | null = clock.seconds(frame - 1, rate).value;
    const after: number | null = clock.seconds(frame + 1, rate).value;
    return before !== null && after !== null && second > before && second < after;
  }
  const entries: AutoMovieRenderExport.IEntry[] = [];
  let frames: number = 0;
  let seconds: number = 0;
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
    if (item.start !== seconds || !Number.isFinite(item.start))
      reject(path + "start", item.start, "A contiguous hard cut without transition overlap");
    else if (rate && frames > 0 && entries.length === i
      && !distinguishable(item.start, frames))
      reject(path + "start", item.start, "An opening distinguishable from neighbouring output frames");
    if (!(item.offset >= 0 && Number.isFinite(item.offset)))
      reject(path + "offset", item.offset, "A nonnegative finite source opening");
    if (!(speed > 0 && Number.isFinite(speed)))
      reject(path + "playbackRate", speed, "A finite positive source rate");
    else if (Number.isFinite(item.offset) && Number.isFinite(item.played)
      && !Number.isFinite(item.offset + speed * item.played))
      reject(path + "played", item.played, "A finite source endpoint");
    seconds = item.start + item.played;
    if (!(item.played > 0 &&
      Number.isFinite(seconds) &&
      seconds > item.start)) {
      reject(
        path + "played",
        item.played,
        "A positive representable output span",
      );
      continue;
    }
    if (rate === null) continue;
    const span: number | null = clock.frameCount(item.played, rate, "exact").value;
    const end: number = frames + (span ?? 0);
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
        origin: frames,
        end,
        outputStartSeconds: item.start,
        sourceStartSeconds: item.offset,
        rate: speed,
      }),
    );
    frames = end;
  }
  if (timeline.runtime !== seconds || !Number.isFinite(timeline.runtime))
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
      fix: "Bind the admitted hard-cut timeline and its exact frame rate.",
    });
  }
}
