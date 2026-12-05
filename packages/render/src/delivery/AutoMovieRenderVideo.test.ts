import { AutoMovieRenderVideo } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderVideo", (): void => {
  test("renders a clip and plans an alpha wrap through the package entry", async (): Promise<void> => {
    const captured: number[] = [];
    const result = await AutoMovieRenderVideo.render(
      { target: "clip", frameFormat: { fps: 4, width: 16, height: 16 }, toneMapping: "none", codec: "h264", pixelFormat: "yuv420p", crf: 20 },
      0.25,
      "capture",
      "result.mp4",
      {
        captureFrame: async (seconds: number): Promise<string> => {
          captured.push(seconds);
          return "frame.png";
        },
        encode: async (): Promise<string> => "encoded.mp4",
      },
    );
    assert.deepEqual([captured, result.output], [[0], "encoded.mp4"]);
    assert.equal(
      AutoMovieRenderVideo.planAlphaWrap({ frameDir: "f", outputPath: "o.mov", frameRate: { numerator: 24, denominator: 1 }, frameCount: 1 }).at(-1),
      "o.mov",
    );
  });
});
