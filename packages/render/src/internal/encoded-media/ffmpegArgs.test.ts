import type { IAutoMovieRenderSpec } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ffmpegArgs } from "./ffmpegArgs";

test("plans H.264 arguments with the specified raster, rate and quality", () => {
  const spec: IAutoMovieRenderSpec = {
    target: "shot",
    frameFormat: { fps: 30, width: 1920, height: 1080 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };
  const expected: readonly string[] = [
    "-y",
    "-framerate", "30",
    "-i", "frames with spaces/frame_%05d.png",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-crf", "20",
    "-bf", "0",
    "-vf", "scale=w=1920:h=1080:out_color_matrix=bt709:out_range=full",
    "-color_primaries", "bt709",
    "-color_trc", "iec61966-2-1",
    "-colorspace", "bt709",
    "-color_range", "pc",
    "-r", "30",
    "-movflags", "+faststart",
    "screening copy.mp4",
  ];
  assert.deepEqual(
    ffmpegArgs(spec, "frames with spaces/frame_%05d.png", "screening copy.mp4"),
    expected,
  );
});
