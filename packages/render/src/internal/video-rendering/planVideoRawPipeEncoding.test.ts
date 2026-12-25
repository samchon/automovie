import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRenderSpec,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import { DELIVERY_FORMATS } from "../encoded-media/DELIVERY_FORMATS";
import { planVideoEncoding } from "./planVideoEncoding";
import { planVideoRawPipeEncoding } from "./planVideoRawPipeEncoding";
import { requireVideoValue } from "../test/requireVideoValue";

describe("planVideoRawPipeEncoding", (): void => {
  const SPEC: IAutoMovieRenderSpec = {
    target: "production",
    frameFormat: { width: 1280, height: 720, fps: 24 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 18,
  };

  test("replaces only the image-sequence input with rawvideo RGBA pipe:0 while preserving every output flag", (): void => {
    const filePlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoEncoding({
      spec: SPEC,
      durationSeconds: 2,
      frameDir: "frames",
      outputPath: "out/film.mp4",
      audio: [{ source: "mix.wav" }],
    }));
    const pipePlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoRawPipeEncoding({
      spec: SPEC,
      durationSeconds: 2,
      frameDir: "frames",
      outputPath: "out/film.mp4",
      audio: [{ source: "mix.wav" }],
    }));
    assert.equal(pipePlan.frameCount, filePlan.frameCount);
    assert.deepEqual(pipePlan.frameRate, filePlan.frameRate);
    assert.deepEqual(pipePlan.args.slice(0, 13), [
      "-v",
      "warning",
      "-y",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-video_size",
      "1280x720",
      "-framerate",
      "24",
      "-i",
      "pipe:0",
    ]);
    // Every flag after the picture input (soundtrack, codec, color, timescales, cut) is identical.
    assert.deepEqual(
      pipePlan.args.slice(13),
      filePlan.args.slice(filePlan.args.indexOf("-i") + 2),
    );
  });

  test("hands FFmpeg 16-bit rgba64le and gbrp16le with PQ transfer for >8-bit HDR formats", (): void => {
    const pqPlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoRawPipeEncoding({
      spec: { ...SPEC, delivery: DELIVERY_FORMATS["hevc-pq"] },
      durationSeconds: 1,
      frameDir: "frames",
      outputPath: "out/film.mp4",
      audio: [],
    }));
    const inputPixFmt: string | undefined = pqPlan.args[pqPlan.args.indexOf("-pix_fmt") + 1];
    assert.equal(inputPixFmt, "rgba64le");
    const filter: string | undefined = pqPlan.args[pqPlan.args.indexOf("-vf") + 1];
    assert.ok(filter !== undefined);
    assert.match(filter, /format=gbrp16le/u);
    assert.match(filter, /tin=smpte2084/u);
    assert.match(filter, /t=smpte2084/u);

    const proresPlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoRawPipeEncoding({
      spec: { ...SPEC, delivery: DELIVERY_FORMATS["prores-hq"] },
      durationSeconds: 1,
      frameDir: "frames",
      outputPath: "out/film.mov",
      audio: [],
    }));
    assert.equal(proresPlan.args[proresPlan.args.indexOf("-pix_fmt") + 1], "rgba64le");
    const proresFilter: string | undefined = proresPlan.args[proresPlan.args.indexOf("-vf") + 1];
    assert.ok(proresFilter !== undefined);
    assert.match(proresFilter, /format=gbrp16le/u);
    assert.match(proresFilter, /tin=iec61966-2-1/u);

    // HLG sets npl=1000 so zimg evaluates the HLG OOTF at system gamma 1.2.
    const hlgPlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoRawPipeEncoding({
      spec: {
        ...SPEC,
        delivery: {
          ...DELIVERY_FORMATS["hevc-pq"],
          name: "hevc-hlg",
          video: {
            ...DELIVERY_FORMATS["hevc-pq"].video,
            color: { primaries: 9, transfer: 18, matrix: 9, fullRange: false },
          },
        },
      },
      durationSeconds: 1,
      frameDir: "frames",
      outputPath: "out/film.mp4",
      audio: [],
    }));
    assert.equal(hlgPlan.args[hlgPlan.args.indexOf("-pix_fmt") + 1], "rgba64le");
    const hlgFilter: string | undefined = hlgPlan.args[hlgPlan.args.indexOf("-vf") + 1];
    assert.ok(hlgFilter !== undefined);
    assert.match(hlgFilter, /format=gbrp16le/u);
    assert.match(hlgFilter, /tin=arib-std-b67/u);
    assert.match(hlgFilter, /npl=1000/u);

    // Alpha-bearing pixel formats preserve alpha via gbrap16le instead of dropping it in gbrp16le.
    const alphaProresPlan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoRawPipeEncoding({
      spec: {
        ...SPEC,
        delivery: {
          ...DELIVERY_FORMATS["prores-hq"],
          video: {
            ...DELIVERY_FORMATS["prores-hq"].video,
            pixelFormat: "yuva444p10le",
          },
        },
      },
      durationSeconds: 1,
      frameDir: "frames",
      outputPath: "out/film.mov",
      audio: [],
    }));
    const alphaFilter: string | undefined = alphaProresPlan.args[alphaProresPlan.args.indexOf("-vf") + 1];
    assert.ok(alphaFilter !== undefined);
    assert.match(alphaFilter, /format=gbrap16le/u);
  });
});
