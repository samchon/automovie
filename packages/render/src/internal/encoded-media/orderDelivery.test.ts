import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieDeliveryFormat, IAutoMovieRenderSpec } from "@automovie/interface";

import { DELIVERY_FORMATS } from "./DELIVERY_FORMATS";
import { orderDelivery } from "./orderDelivery";

const SPEC: IAutoMovieRenderSpec = {
  target: "film",
  frameFormat: { width: 64, height: 36, fps: 24000 / 1001 },
  toneMapping: "none",
  codec: "h264",
  pixelFormat: "yuv420p",
  crf: 20,
};
const PLAN = { frameCount: 240, frameRate: { numerator: 24_000, denominator: 1001 } };

test("orders the exact duration and each stream a format states", (): void => {
  const film = orderDelivery(SPEC, PLAN, 1);
  assert.deepEqual(film.duration, { numerator: 240_240, denominator: 24_000 });
  assert.deepEqual(film.streams, [
    { kind: "video", codec: "h264", width: 64, height: 36, frameRate: PLAN.frameRate, colour: { primaries: "bt709", transfer: "iec61966-2-1", matrix: "bt709", range: "pc" } },
    { kind: "audio", codec: "aac", sampleRate: 48_000, channels: 2, trailingSamples: 1_023 },
  ]);
  assert.equal(orderDelivery(SPEC, PLAN, 0).streams.length, 1);
  // Several tracks have one format.
  assert.deepEqual(orderDelivery(SPEC, PLAN, 2).streams.slice(1), [film.streams[1], film.streams[1]]);

  const order = (delivery: IAutoMovieDeliveryFormat): ReturnType<typeof orderDelivery>["streams"] => orderDelivery({ ...SPEC, delivery }, PLAN, 1).streams;
  assert.deepEqual(order(DELIVERY_FORMATS["hevc-pq"])[0], {
    ...film.streams[0],
    codec: "hevc",
    pixelFormat: "yuv420p10le",
    colour: { primaries: "bt2020", transfer: "smpte2084", matrix: "bt2020nc", range: "tv" },
  });
  // ProRes states no range, and PCM ends with the film.
  assert.deepEqual(order(DELIVERY_FORMATS["prores-hq"]), [
    { ...film.streams[0], codec: "prores", pixelFormat: "yuv422p10le", colour: { primaries: "bt709", transfer: "bt709", matrix: "bt709" } },
    { kind: "audio", codec: "pcm_s24le", sampleRate: 48_000, channels: 2 },
  ]);
});
