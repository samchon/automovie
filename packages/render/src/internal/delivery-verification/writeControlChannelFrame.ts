import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieDrawnPass,
  IAutoMovieMaskColor,
} from "@automovie/interface";

import { framePath } from "../capture-guides/framePath";
import { passFrames } from "../capture-guides/passFrames";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import type { IControlChannelReport } from "./IControlChannelReport";
import type { IControlChannelWriter } from "./IControlChannelWriter";
import { admitControlChannelMask } from "./admitControlChannelMask";
import { readSha256Hex } from "./readSha256Hex";

/**
 * Write one output frame's control pictures, `pictures` holding one drawn pass
 * per control pass in the same order.
 *
 * Each picture is PNG-encoded and written beside the writer's own files under
 * its pass, such as `frame_042.depth.png`, through the host's `write`, and the SHA-256 of the
 * written bytes is kept, not of the pixels, because a manifest digests files.
 * Frames must be added once each, in index order.
 *
 * It rejects when a picture is of another pass than expected, when the mask
 * palette changes between frames, or when a write fails.
 */
export async function writeControlChannelFrame(
  writer: IControlChannelWriter,
  index: number,
  seconds: number,
  pictures: readonly IAutoMovieDrawnPass[],
): Promise<void> {
  for (const [slot, { id: pass, transparent }] of writer.passes.entries()) {
    const drawn: IAutoMovieDrawnPass | undefined = pictures[slot];
    if (drawn?.pass !== pass)
      throw new Error(
        `Control frame ${index} has no ${pass} picture in its place`,
      );
    const report: IControlChannelReport = writer.reports[slot]!;
    // A pass that has reported a palette once is asked for it at every frame.
    if (drawn.semanticMask !== undefined || report.mask !== undefined)
      admitControlChannelMask(report, index, drawn.semanticMask ?? null);
    if (drawn.maskColors !== undefined)
      report.maskColors = new Map([
        ...report.maskColors,
        ...drawn.maskColors.map((
          entry: IAutoMovieMaskColor,
        ): [string, IAutoMovieMaskColor] => [`${entry.color} ${entry.address}`, entry]),
      ]);
    report.landmarkSet ??= drawn.landmarkSet;
    if (drawn.undrawn !== undefined)
      report.undrawn = new Set([...report.undrawn, ...drawn.undrawn]);
    // The alpha of a pass that is transparent by itself is its compositing
    // matte; a transparent channel's alpha is its coverage.
    const bytes: Uint8Array = await encodeRasterPng(drawn.picture, {
      alpha:
        writer.transparent === true || transparent === true,
    });
    await writer.write(framePath(passFrames(writer.files, pass), index), bytes);
    writer.frames[slot]!.push({
      index,
      seconds,
      sha256: readSha256Hex(
        AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
      ),
    });
  }
}
