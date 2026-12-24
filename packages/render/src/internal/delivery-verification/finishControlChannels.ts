import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieGuidePass,
  IAutoMovieControlRecord,
} from "@automovie/interface";

import { framePattern } from "../capture-guides/framePattern";
import { passFrames } from "../capture-guides/passFrames";
import { controlConvention } from "../encoded-media/controlConvention";
import { findRenderPass } from "../render-passes/findRenderPass";
import type { IControlChannelWriter } from "./IControlChannelWriter";
import { readSha256Hex } from "./readSha256Hex";

/**
 * The channels written, in pass order, each with its convention, its input
 * pattern, its frames and its sequence digest.
 *
 * The `mask` pass's convention is taken from the palette the first mask frame
 * reported, or the positional ramp when none was written.
 */
export function finishControlChannels(
  writer: IControlChannelWriter,
): IAutoMovieControlRecord.IChannel[] {
  return writer.passes.map(
    (
      pass: Exclude<AutoMovieGuidePass, "beauty">,
      slot: number,
    ): IAutoMovieControlRecord.IChannel => {
      const frames: IAutoMovieControlRecord.IFrame[] = writer.frames[slot]!;

      // The sequence digest hashes the frame digests as text lines, so a
      // reader recomputes it from the record alone.
      const lines: string = frames
        .map(
          (frame: IAutoMovieControlRecord.IFrame): string =>
            `${frame.sha256}\n`,
        )
        .join("");
      return {
        pass,
        convention: controlConvention(pass, writer.mask ?? null, {
          depth: writer.depth,
          pose: writer.pose,
          landmarks: writer.landmarks,
          landmarkSet: writer.landmarkSet,
        }),
        ...(writer.transparent === true &&
        findRenderPass(pass).transparent !== true
          ? { alpha: "coverage" as const }
          : {}),
        ...(writer.undrawn[slot]!.size === 0
          ? {}
          : { undrawn: [...writer.undrawn[slot]!] }),
        inputPattern: framePattern(
          passFrames({ ...writer.files, folder: "" }, pass),
        ),
        frameCount: frames.length,
        sequenceSha256: readSha256Hex(
          AutoMovieGeometryPicture.digestAutoMovieBytes(
            new TextEncoder().encode(lines),
          ),
        ),
        frames,
      };
    },
  );
}
