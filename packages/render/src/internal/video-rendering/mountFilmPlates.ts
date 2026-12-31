import type {
  IAutoMovieCaptureSubject,
  IAutoMovieCompilerFilm,
  IAutoMovieDrawnPass,
  IAutoMovieProductionReader,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import type { AutoMovieRenderDrawSession } from "../../draw/AutoMovieRenderDrawSession";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import { listStagedPlays } from "../production-scheduling/listStagedPlays";
import { lowerFilmEventSound } from "../production-scheduling/lowerFilmEventSound";
import { playedCue } from "../production-scheduling/playedCue";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { productionTimeline } from "../production-scheduling/productionTimeline";
import { SRGB_BYTE_LIGHT } from "../raster-processing/SRGB_BYTE_LIGHT";
import { decodePng } from "../raster-processing/decodePng";
import { encodeSrgbByte } from "../raster-processing/encodeSrgbByte";
import { narrowPngTexels } from "../raster-processing/narrowPngTexels";
import { packSrgbBytesToDeep } from "../raster-processing/packSrgbBytesToDeep";

/**
 * Place one full-raster plate per occurrence in a hard cut. The private scene
 * has no camera, callbacks or placement history. A seek selects the plate at
 * the exact opening published by Film. Decode only pictures actually drawn.
 */
export function mountFilmPlates(
  name: string,
  production: IAutoMovieProductionReader,
  width: number,
  height: number,
  plates: Readonly<Record<string, string>>,
  read: (file: string) => Promise<Uint8Array>,
  eventSound?: true,
): Pick<AutoMovieRenderDrawSession, "subject" | "backend" | "frame" | "flow" | "close"> {
  const result = productionSchedule(production);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width <= 0 || height <= 0 || !Number.isSafeInteger(width * height * 8))
    throw new Error("A film plate needs a positive integral raster.");
  const schedule: IAutoMovieCompilerFilm.ISchedule = result.value;
  const events = statelessFilm().events(production);
  const layout: IAutoMovieProductionReader["layout"] = production.layout;
  const plays = events.value?.some((event) => event.staged !== undefined)
    ? listStagedPlays(production, layout)
    : undefined;
  const diagnostics = projectInspectionResult("playback-cue-admission", events);
  const frames: Map<number, IAutoMovieCompilerFilm.IFrame> = new Map();
  const sources: Map<string, string> = new Map();
  for (const frame of schedule.frames) {
    const entry: string | null = frame.shown;
    if (entry === null || frame.entries.length !== 1 || frame.entries[0] !== entry ||
        frame.transition !== null || frame.weights !== undefined || !Object.hasOwn(plates, entry))
      throw new Error(`Expected a single plate for frame ${frame.index} of "${name}".`);
    if (!sources.has(entry)) sources.set(entry, plates[entry]!);
    frames.set(frame.productionSecond, frame);
  }
  const spans = schedule.frameDependencies?.map((span): IAutoMovieCompilerFilm.IFrameDependency => {
    if (!span.complete) return span;
    const files: Set<string> = new Set(span.files);
    // Film splits a span at every change of the ordered entry list.
    files.add(sources.get(schedule.frames[span.startFrame]!.shown!)!);
    return { ...span, files: [...files].sort() };
  });
  const subject: IAutoMovieCaptureSubject = {
    name, width, height,
    durationSeconds: schedule.terminal,
    fps: schedule.rate.numerator / schedule.rate.denominator,
    schedule: spans === undefined ? schedule : { ...schedule, frameDependencies: spans },
    ...(result.warnings?.length && { scheduleFindings: result.warnings }),
    cut: productionTimeline(layout),
    ...(eventSound && { soundEventPreparation: lowerFilmEventSound(production) }),
    playedCues: (events.value ?? []).flatMap((event) => playedCue(event, production, plays) ?? []),
    views: [], marks: [], drawables: [],
  };
  let closed: boolean = false;
  let last: string | undefined;
  let picture: Promise<IAutoMovieRasterImage> | undefined;
  async function load(file: string): Promise<IAutoMovieRasterImage> {
    const raster: IAutoMovieRasterImage = narrowPngTexels(
      await decodePng(await read(file), { checksums: true, transparency: true }),
    );
    if (raster.width !== width || raster.height !== height)
      throw new Error(`Plate "${file}" does not match the ${width} × ${height} raster.`);
    return raster;
  }
  const session: Pick<AutoMovieRenderDrawSession, "subject" | "backend" | "frame" | "flow" | "close"> = {
    backend: "automovie/png-plate/1",
    subject: structuredClone(subject),
    async frame(seconds, passes, inspection, background, diagnosticPass, options) {
      const frame = frames.get(seconds);
      if (closed || !frame || !Object.is(frame.productionSecond, seconds))
        throw new Error(`No mounted plate at ${seconds} seconds.`);
      if (passes.length !== 1 || passes[0] !== "beauty" || options?.pick || options?.track)
        throw new Error("An image plate supplies only the beauty pass.");
      const file: string = sources.get(frame.shown!)!;
      if (last !== file) {
        last = file;
        picture = load(file);
      }
      const raster: IAutoMovieRasterImage = await picture!;
      if (closed) throw new Error("The film plates were released.");
      const pixels: Uint8ClampedArray = raster.pixels.slice();
      if (background !== "transparent") {
        for (let i: number = 3; i < pixels.length; i += 4) {
          const alpha: number = pixels[i]! / 255;
          if (alpha === 1) continue;
          for (let c: number = i - 3; c < i; ++c)
            pixels[c] = encodeSrgbByte(SRGB_BYTE_LIGHT[pixels[c]!]! * alpha);
          pixels[i] = 255;
        }
      }
      const pass: IAutoMovieDrawnPass = {
        pass: "beauty",
        picture: {
          width, height,
          pixels: options?.deep === undefined ? pixels : new Uint8ClampedArray(
            packSrgbBytesToDeep(new Uint8Array(pixels.buffer), options.deep).buffer,
          ),
        },
      };
      if (inspection && (diagnosticPass === undefined || diagnosticPass === "beauty"))
        pass.diagnostics = {
          scope: frame.shown!,
          time: { filmTime: seconds, outputFrame: frame.index },
          ...structuredClone(diagnostics),
        };
      return [pass];
    },
    async flow() {
      throw new Error("Image plates carry no surface motion.");
    },
    async close() {
      closed = true;
      frames.clear();
      sources.clear();
      picture = undefined;
    },
  };
  return Object.freeze(session);
}
