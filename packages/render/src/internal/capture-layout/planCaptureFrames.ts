import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureFramePlan,
  IAutoMovieCaptureFramePlanProps,
  IAutoMovieCaptureTime,
  IAutoMovieCaptureWindow,
  IAutoMovieResult,
} from "@automovie/interface";

import { REVIEW_CADENCE } from "../capture-host/REVIEW_CADENCE";
import { refuseCaptureAdmission } from "../capture-host/refuseCaptureAdmission";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";

/**
 * Plan the instants a capture draws, for a drawn scene and for a video file
 * alike: an even sampling or explicit seconds, merged with every frame within
 * `window` of each event and each cut. A window of time covers the frames
 * within half of it on each side, so an event lasts as long on the sheet at any
 * frame rate.
 *
 * The subject's frames are the indices `0` to `N - 1` on the encoded grid,
 * frame `i` showing second `i / fps`. An even
 * sample is moved to the nearest frame, so every still is a frame the subject
 * encodes, and stops before `to`. An explicit second is kept as written. The
 * frame nearest an event or a cut is clamped to the grid, and its window
 * runs the same number of frames to each side, cut at the first and
 * last frame. The result is in time order with every frame once, and each
 * window is listed with whether the bounds cut it.
 *
 * A sampling by movement comes here as the seconds the drawn subject chose. One
 * that comes unchosen, as for a video file, is sampled at a review's even
 * cadence, with a warning.
 *
 * It reports a frame rate or duration that is not positive, a sampling that
 * starts at or after the subject's end or ends past it, an explicit second,
 * event or cut outside `[0, durationSeconds]`, and a window that is negative or
 * not a whole number of frames.
 *
 * ```ts
 * planCaptureFrames({
 *   durationSeconds: 4,
 *   fps: 30,
 *   sampling: { kind: "even", from: 0, to: null, rate: 5 },
 *   events: [2],
 *   cuts: [],
 *   window: 3,
 * });
 * // frames 0, 6, 12, ... with 57 to 63 around the event
 * ```
 */
export function planCaptureFrames(
  props: IAutoMovieCaptureFramePlanProps,
): IAutoMovieResult<IAutoMovieCaptureFramePlan, IAutoMovieCaptureAdmissionError, null> {
  const { durationSeconds, fps, sampling } = props;
  if (sampling.kind === "movement") {
    const [seconds, parts]: readonly [number, number] = REVIEW_CADENCE;
    const rate: number = parts / seconds;
    const planned: ReturnType<typeof planCaptureFrames> = planCaptureFrames({
      ...props,
      sampling: { kind: "even", from: sampling.from, to: sampling.to, rate },
    });
    if (!planned.success) return planned;
    return {
      ...planned,
      warnings: [
        ...(planned.warnings ?? []),
        {
          domain: "inspection",
          kind: "capture-admission",
          severity: "warning",
          type: "clock",
          path: "request.sampling",
          value: sampling,
          expected: "A drawn subject, whose movement can be read.",
          reason: `This source does not tell its movement, so it was sampled ${rate} times a second; a faster movement may lie between two stills`,
          fix: "Capture the drawn subject, or state a rate or events.",
        },
      ],
    };
  }
  if (fps <= 0)
    return refuseCaptureAdmission(
      "clock", "subject.fps", fps, "A positive frame rate.",
      `A capture's frame rate ${fps} is not positive`,
      "Supply the subject's frame rate.",
    );
  if (durationSeconds <= 0)
    return refuseCaptureAdmission(
      "clock", "subject.durationSeconds", durationSeconds, "A positive duration.",
      `A capture's duration ${durationSeconds} s is not positive`,
      "Supply the duration of the source holding the captured frames.",
    );
  if (
    typeof props.window === "number"
      ? !Number.isSafeInteger(props.window) || props.window < 0
      : props.window.seconds < 0
  )
    return refuseCaptureAdmission(
      "clock", "request.window", props.window,
      "A nonnegative whole number of frames, or nonnegative seconds.",
      typeof props.window === "number"
        ? `A capture window of ${props.window} frames is not a whole number`
        : `A capture window of ${props.window.seconds} s is negative`,
      "Choose a nonnegative integral number of neighboring frames, or a time.",
    );
  return withFrameGrid<ReturnType<typeof planCaptureFrames>>(fps, (grid) => {
    const count: number = grid.frame(durationSeconds);
    if (
      count === 0 &&
      (sampling.kind === "even" ||
        props.events.length !== 0 ||
        props.cuts.length !== 0)
    )
      return refuseCaptureAdmission(
        "clock", "subject", { durationSeconds, fps },
        "At least one encoded frame for sampling or event windows.",
        "The subject's clock supplies no encoded capture frames",
        "Choose a source with frames or request exact seconds.",
      );
    function inside(seconds: number): boolean {
      return seconds >= 0 && seconds <= durationSeconds;
    }

    // Instants keyed by what they show: a frame index, or a second between frames.
    const instants: Map<string, IAutoMovieCaptureTime> = new Map();
    function addFrame(frame: number): void {
      instants.set(`f${frame}`, { seconds: grid.seconds(frame), frame });
    }
    if (sampling.kind === "at")
      for (const [index, seconds] of sampling.seconds.entries()) {
        if (!inside(seconds))
          return refuseCaptureAdmission(
            "clock", `request.sampling.seconds[${index}]`, seconds,
            `A second in [0, ${durationSeconds}].`,
            `Capture second ${seconds} lies outside 0-${durationSeconds} s`,
            "Choose a time within the subject.",
          );
        const nearest: number | null = grid.exact(seconds);
        if (nearest !== null && nearest < count) addFrame(nearest);
        else instants.set(`s${seconds}`, { seconds, frame: null });
      }
    else {
      const to: number = sampling.to ?? durationSeconds;
      if (!inside(sampling.from) || !inside(to) || sampling.from >= to)
        return refuseCaptureAdmission(
          "clock", "request.sampling", sampling,
          `An increasing interval in [0, ${durationSeconds}].`,
          `A capture sampling of ${sampling.from}-${to} s does not lie within the subject's 0-${durationSeconds} s`,
          "Sample an increasing interval within the subject.",
        );
      if (sampling.rate <= 0)
        return refuseCaptureAdmission(
          "clock", "request.sampling.rate", sampling.rate, "A positive sampling rate.",
          "A capture's sampling rate must be positive",
          "Choose a positive number of samples per second.",
        );
      const samples: number = Math.max(
        1,
        Math.ceil((to - sampling.from) * sampling.rate),
      );
      if (sampling.rate >= fps) {
        // Consecutive requests are at most one frame apart. Jump directly to
        // their distinct native indices instead of revisiting each frame.
        const first: number = Math.min(
          count - 1,
          grid.frame(sampling.from),
        );
        let final: number = sampling.from + (samples - 1) / sampling.rate;
        if (final >= to && samples > 1)
          final = sampling.from + (samples - 2) / sampling.rate;
        const last: number = Math.min(count - 1, grid.frame(final));
        for (let frame: number = first; frame <= last; frame++) addFrame(frame);
      } else {
        for (let sample: number = 0; sample < samples; sample++) {
          const seconds: number = sampling.from + sample / sampling.rate;
          if (seconds >= to) break;
          addFrame(Math.min(count - 1, grid.frame(seconds)));
        }
      }
    }

    // Every frame around each event and cut.
    const window: number =
      typeof props.window === "number"
        ? props.window
        : grid.frame(props.window.seconds / 2, "floor");
    const windows: IAutoMovieCaptureWindow[] = [];
    for (const [kind, list] of [
      ["event", props.events],
      ["cut", props.cuts],
    ] as const)
      for (const [index, seconds] of list.entries()) {
        if (!inside(seconds))
          return refuseCaptureAdmission(
            "clock", kind === "event" ? `request.events[${index}]` : `cuts[${index}]`, seconds,
            `A second in [0, ${durationSeconds}].`,
            `Capture ${kind} at ${seconds} s lies outside 0-${durationSeconds} s`,
            "Provide an event or cut time within the subject.",
          );
        const ideal: number = grid.frame(seconds);
        const frame: number = Math.min(count - 1, ideal);
        const first: number = Math.max(0, frame - window);
        const last: number = Math.min(count - 1, frame + window);
        for (let index: number = first; index <= last; index++) addFrame(index);
        windows.push({
          kind,
          seconds,
          frame,
          first,
          last,
          clipped:
            ideal !== frame ||
            first !== frame - window ||
            last !== frame + window,
        });
      }

    return {
      success: true,
      value: {
        times: [...instants.values()].sort(
          (a: IAutoMovieCaptureTime, b: IAutoMovieCaptureTime): number =>
            a.seconds - b.seconds,
        ),
        windows,
      },
    };
  });
}
