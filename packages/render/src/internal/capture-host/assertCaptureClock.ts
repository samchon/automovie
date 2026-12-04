import type {
  IAutoMovieAssertCaptureClockExpected,
  IAutoMovieAssertCaptureClockHost,
} from "@automovie/interface";

/**
 * Require page readiness and the commissioned clock.
 *
 * Frame count must equal the integer product of duration and frame rate.
 */
export function assertCaptureClock(
  host: IAutoMovieAssertCaptureClockHost,
  expected: IAutoMovieAssertCaptureClockExpected,
): void {
  if (
    host.ready !== true ||
    host.durationSeconds !== expected.durationSeconds ||
    host.fps !== expected.fps ||
    host.frameCount !== host.durationSeconds * host.fps
  )
    throw new Error(
      "The capture page does not expose the complete commissioned clock",
    );
}
