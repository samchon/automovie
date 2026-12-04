import type { IAutoMoviePlanViewerFrameTimesRequest } from "@automovie/interface";

import { countEncodedFrames } from "../internal/encoded-timing/countEncodedFrames";

/** Public operations for Auto Movie Render Scrub. */
export namespace AutoMovieRenderScrub {
  /**
   * The capture instants, in seconds, of a clip of `durationSeconds` sampled at
   * `fps` frames per second.
   *
   * The schedule has `N = round(durationSeconds * fps)` frames at `t = i / fps`
   * for `i` from 0 to `N - 1`. Each instant is one IEEE division of the frame
   * index, never a running sum, so the same spec yields the same instants on
   * every machine; that reproducibility is what separates a deterministic render
   * from a stochastic diffusion video. A non-finite or non-positive `fps` or
   * duration, or a duration shorter than half a frame, yields no frames.
   */
  export function frameTimes(fps: number, durationSeconds: number): number[] {
    return Array.from(
      { length: countEncodedFrames(fps, durationSeconds) },
      (_: unknown, index: number): number => index / fps,
    );
  }

  /**
   * Plan the film seconds whose frames a still capture writes.
   *
   * Give either explicit `at` seconds, or a `from`–`to` range sampled every
   * `every` frames or every `step` seconds. Range samples are aligned to the
   * encoded frame grid at `fps`, so each still matches a frame the video encodes;
   * explicit seconds are kept as given. The result is sorted, without repeats,
   * and every second lies in `[0, durationSeconds]`.
   */
  export function planViewerFrameTimes(
    request: IAutoMoviePlanViewerFrameTimesRequest,
  ): number[] {
    const fps: number = request.fps;
    const durationSeconds: number = request.durationSeconds;
    if (fps <= 0) throw new Error("fps must be positive");
    if (durationSeconds <= 0) throw new Error("durationSeconds must be positive");
    function inFilm(seconds: number): boolean {
      return seconds >= 0 && seconds <= durationSeconds;
    }
    const ranged: boolean =
      request.from !== undefined ||
      request.to !== undefined ||
      request.every !== undefined ||
      request.step !== undefined;
    if ((request.at !== undefined) === ranged)
      throw new Error("Give either at seconds or a from-to range, not both");

    if (request.at !== undefined) {
      if (request.at.length === 0)
        throw new Error("at needs at least one second");
      for (const seconds of request.at)
        if (!inFilm(seconds))
          throw new Error(`${seconds} lies outside 0-${durationSeconds} s`);
      return [...new Set(request.at)].sort(
        (a: number, b: number): number => a - b,
      );
    }

    const from: number | undefined = request.from;
    const to: number | undefined = request.to;
    const every: number | undefined = request.every;
    const step: number | undefined = request.step;
    if (from === undefined || to === undefined)
      throw new Error("A range needs both from and to");
    if (!inFilm(from) || !inFilm(to) || from > to)
      throw new Error(
        `The range must satisfy 0 <= from <= to <= ${durationSeconds}`,
      );
    if ((every === undefined) === (step === undefined))
      throw new Error("A range needs exactly one of every or step");
    // A frame stride indexes the encoded grid; a fractional one lands between frames.
    if (every !== undefined && (every <= 0 || !Number.isInteger(every)))
      throw new Error("every must be a positive whole number of frames");
    if (step !== undefined && step <= 0) throw new Error("step must be positive");

    const first: number = Math.max(0, Math.ceil(from * fps - 1e-9));
    const last: number = Math.min(
      countEncodedFrames(fps, durationSeconds) - 1,
      Math.floor(to * fps + 1e-9),
    );
    if (first > last) return [];

    const frames: number[] = [];

    // Sub-frame intervals reach every rounded frame without adding new instants.
    if (every !== undefined || (step !== undefined && step * fps < 1)) {
      const interval: number = every ?? 1;
      for (let index: number = first; index <= last; index += interval)
        frames.push(index);
    } else if (step !== undefined) {
      for (let sample: number = 0; ; sample++) {
        const index: number = Math.round((from + sample * step) * fps);
        if (index > last) break;
        if (index >= first && frames.at(-1) !== index) frames.push(index);
      }
    }
    return frames.map((index: number): number => index / fps);
  }
}
