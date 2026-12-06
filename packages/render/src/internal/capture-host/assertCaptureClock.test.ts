import type { IAutoMovieAssertCaptureClockHost } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertCaptureClock } from "./assertCaptureClock";

const MESSAGE: RegExp = /^Error: The capture page does not expose the complete commissioned clock$/;

function host(): IAutoMovieAssertCaptureClockHost {
  return { ready: true, durationSeconds: 2, fps: 24, frameCount: 48 };
}

describe("assertCaptureClock", (): void => {
  test("accepts a ready page whose clock matches the commission and covers every frame", (): void => {
    assertCaptureClock(host(), { durationSeconds: 2, fps: 24 });
  });

  test("refuses a page that is not ready", (): void => {
    assert.throws(() => assertCaptureClock({ ...host(), ready: false }, { durationSeconds: 2, fps: 24 }), MESSAGE);
  });

  test("refuses a duration or rate other than the commissioned one", (): void => {
    assert.throws(() => assertCaptureClock(host(), { durationSeconds: 3, fps: 24 }), MESSAGE);
    assert.throws(() => assertCaptureClock(host(), { durationSeconds: 2, fps: 30 }), MESSAGE);
  });

  test("refuses a frame count other than duration times rate", (): void => {
    assert.throws(() => assertCaptureClock({ ...host(), frameCount: 47 }, { durationSeconds: 2, fps: 24 }), MESSAGE);
  });
});
