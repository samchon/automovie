import type { IAutoMovieCaptureVideoSource } from "@automovie/interface";

import type { ISceneCutReportFrame } from "./ISceneCutReportFrame";
import { METADATA_DECIMAL } from "./METADATA_DECIMAL";

/**
 * Read the report of `planVideoSceneCuts` into the file's scene cuts:
 * the second each new scene starts and its `scdet` score, in the report's
 * order.
 *
 * The report is FFmpeg's `metadata` print: a `frame:<n> pts:<t>
 * pts_time:<seconds>` line per marked frame, followed by `key=value` lines
 * among which `lavfi.scd.score` and `lavfi.scd.time`. A frame's second is its
 * `lavfi.scd.time`, or its `pts_time` when that key is missing. Line endings
 * may be `\n` or `\r\n`, and other keys are ignored. An empty report means the
 * file has no cut at the threshold used.
 *
 * It throws naming the frame for a marked frame without a readable second or
 * score.
 */
export function readVideoSceneCuts(
  report: string,
): IAutoMovieCaptureVideoSource["cuts"] {
  const cuts: IAutoMovieCaptureVideoSource["cuts"] = [];
  let frame: ISceneCutReportFrame | null = null;
  function close(): void {
    if (frame === null) return;
    const header: RegExpExecArray | null = /pts_time:(\S+)/u.exec(frame.header);
    const time: string | undefined =
      frame.values.get("lavfi.scd.time") ?? header?.[1];
    const scored: string | undefined = frame.values.get("lavfi.scd.score");
    if (
      time === undefined ||
      scored === undefined ||
      !METADATA_DECIMAL.test(time) ||
      !METADATA_DECIMAL.test(scored)
    )
      throw new Error(
        `The scene-cut report's frame "${frame.header}" has no readable time and score`,
      );
    cuts.push({ seconds: Number(time), score: Number(scored) });
  }
  for (const line of report.split(/\r?\n/u)) {
    const text: string = line.trim();
    if (text.startsWith("frame:")) {
      close();
      frame = { header: text, values: new Map() };
      continue;
    }
    const equals: number = text.indexOf("=");
    if (frame !== null && equals > 0)
      frame.values.set(text.slice(0, equals), text.slice(equals + 1));
  }
  close();
  return cuts;
}
