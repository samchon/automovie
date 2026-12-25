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
import { digestFrameSequence } from "./digestFrameSequence";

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
      return {
        pass: pass.id,
        convention: controlConvention(pass, {
          values: readPassSettings(pass, writer.settings?.[pass.id]),
          semanticMask: report.mask,
          maskColors: [...report.maskColors.values()],
          depth: writer.depth,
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
        sequenceSha256: digestFrameSequence(
          frames.map(({ sha256 }: IAutoMovieControlRecord.IFrame): string => sha256),
        ),
        frames,
      };
    },
  );
}
