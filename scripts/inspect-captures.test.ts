import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { test } from "node:test";
import pngjs from "pngjs";

import "./opencv/matchCaptures.test.ts";
import "./opencv/measureCapturePair.test.ts";
import { readCaptureRaster } from "./opencv/readCaptureRaster.ts";

test("decodes the recorded PNG without altering the alpha or raster", async () => {
  const png = new pngjs.PNG({ width: 2, height: 1 });
  png.data.set([255, 0, 0, 0, 0, 15, 0, 255]);
  const bytes = pngjs.PNG.sync.write(png);
  const still = {
    record: join("capture", "record.json"), file: "mask.png", width: 2, height: 1,
    pass: "mask", sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  const read = async (path: string): Promise<Buffer> => {
    assert.equal(path, join("capture", "mask.png"));
    return bytes;
  };
  const raster = await readCaptureRaster(still, read);
  assert.deepEqual(raster.rgba, png.data);
  await assert.rejects(readCaptureRaster({ ...still, width: 1 }, read), /recorded/);
  await assert.rejects(readCaptureRaster({ ...still, file: "../mask.png" }, read), /local PNG/);
  await assert.rejects(readCaptureRaster({ ...still, sha256: "0".repeat(64) }, read), /changed/);
  const corrupted = Buffer.from(bytes);
  corrupted[29] ^= 1;
  const sha256 = createHash("sha256").update(corrupted).digest("hex");
  await assert.rejects(readCaptureRaster({ ...still, sha256 }, async () => corrupted), /CRC/i);
});
