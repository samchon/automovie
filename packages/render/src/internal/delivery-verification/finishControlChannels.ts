import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieControlRecord,
  IAutoMovieInspectionPass,
} from "@automovie/interface";

import { framePattern } from "../capture-guides/framePattern";
import { passFrames } from "../capture-guides/passFrames";
import { controlConvention } from "../encoded-media/controlConvention";
import { readPassSettings } from "../render-passes/readPassSettings";
import type { IControlChannelReport } from "./IControlChannelReport";
import type { IControlChannelWriter } from "./IControlChannelWriter";
import { readSha256Hex } from "./readSha256Hex";

/**
 * The channels written, in pass order, each with its convention, its input
 * pattern, its frames and its sequence digest.
 */
export function finishControlChannels(
  writer: IControlChannelWriter,
): IAutoMovieControlRecord.IChannel[] {
  return writer.passes.map(
    (
      pass: IAutoMovieInspectionPass,
      slot: number,
    ): IAutoMovieControlRecord.IChannel => {
      const frames: IAutoMovieControlRecord.IFrame[] = writer.frames[slot]!;
      const report: IControlChannelReport = writer.reports[slot]!;

      // The sequence digest hashes the frame digests as text lines, so a
      // reader recomputes it from the record alone.
      const lines: string = frames
        .map(
          (frame: IAutoMovieControlRecord.IFrame): string =>
            `${frame.sha256}\n`,
        )
        .join("");
      return {
        pass: pass.id,
        convention: controlConvention(pass, {
          values: readPassSettings(pass, writer.settings?.[pass.id]),
          semanticMask: report.mask,
          depth: writer.depth,
          landmarks: writer.landmarks,
          landmarkSet: report.landmarkSet,
        }),
        ...(writer.transparent === true && pass.transparent !== true
          ? { alpha: "coverage" as const }
          : {}),
        ...(report.undrawn.size === 0
          ? {}
          : { undrawn: [...report.undrawn] }),
        inputPattern: framePattern(
          passFrames({ ...writer.files, folder: "" }, pass.id),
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
