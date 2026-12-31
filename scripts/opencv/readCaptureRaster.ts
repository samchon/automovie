import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import pngjs from "pngjs";

import type { ICaptureRaster } from "./captureTypes.ts";

/** Decode the exact still owned by the record, without rescaling its pixels. */
interface IRecordedRaster {
  record: string;
  file: string;
  sha256: string;
  width: number;
  height: number;
  pass: string;
}

/** Read only a plain file name relative to the record that claims it. */
export async function readCaptureRaster(
  still: IRecordedRaster,
  read: (path: string) => Promise<Buffer>,
): Promise<ICaptureRaster> {
  const { file, pass, width, height } = still;
  if (/[\\/:\0]/u.test(file) || !/\.png$/i.test(file))
    throw new Error(`Expected a local PNG name in ${still.record}.`);
  const path = join(dirname(still.record), file);
  const bytes = await read(path);
  if (createHash("sha256").update(bytes).digest("hex") !== still.sha256)
    throw new Error(`${path} changed since capture. Restore or recapture the original still.`);
  if (bytes.length < 29 || bytes.readUInt32BE(16) !== width ||
      bytes.readUInt32BE(20) !== height || bytes[24] !== 8)
    throw new Error(`${path} must be an 8-bit mask at the recorded ${width} × ${height}.`);
  const png = pngjs.PNG.sync.read(bytes, { checkCRC: true });
  if (png.width !== width || png.height !== height)
    throw new Error(`${path} decoded at a different raster size than its capture.`);
  return { width, height, pass, rgba: png.data };
}
