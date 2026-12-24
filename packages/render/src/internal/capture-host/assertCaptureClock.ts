import type {
  IAutoMovieAssertCaptureClockExpected,
  IAutoMovieAssertCaptureClockHost,
} from "@automovie/interface";

import { withFrameGrid } from "../encoded-timing/withFrameGrid";

/**
 * Require page readiness and the commissioned clock.
 *
 * The frame count must be the one that the exact rate's encoded grid gives the
 * duration, whose shortened last interval has a frame of its own.
 */
export function assertCaptureClock(
  host: IAutoMovieAssertCaptureClockHost,
  expected: IAutoMovieAssertCaptureClockExpected,
): void {
  if (
    host.ready !== true ||
    host.durationSeconds !== expected.durationSeconds ||
    host.fps !== expected.fps ||
    host.frameCount !==
      withFrameGrid(host.fps, (grid) =>
        grid.frame(host.durationSeconds, "ceiling"),
      )
  )
    throw new Error(
      "The capture page does not expose the complete commissioned clock",
    );
}
