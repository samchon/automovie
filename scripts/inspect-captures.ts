import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { matchCaptures } from "./opencv/matchCaptures.ts";
import { isHumanCapture, matchHumanCaptures } from "./opencv/matchHumanCaptures.ts";
import { measureCapturePair } from "./opencv/measureCapturePair.ts";
import { readCaptureRaster } from "./opencv/readCaptureRaster.ts";
import { readOpenCV } from "./opencv/readOpenCV.ts";

async function capture(file: string) {
  const path = resolve(file);
  const record: unknown = JSON.parse(await readFile(path, "utf8"));
  return { path, record };
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Point reviewers to the pixels and regions that warrant a closer look. */
function findings(metrics: ReturnType<typeof measureCapturePair>): string[] {
  const lines: string[] = [];
  for (const side of ["before", "after"] as const) {
    const mask = metrics[side];
    if (mask.components.some((region) => region.touchesEdge))
      lines.push(`Check framing in the ${side} still. Foreground reaches the raster edge.`);
    for (const key of ["islands", "holes"] as const)
      if (mask[key].length) {
        const { x, y, width, height } = mask[key][0]!;
        lines.push(`Inspect ${mask[key].length} ${key} in the ${side} still, starting at (${x}, ${y}) in a ${width} × ${height} box.`);
      }
  }
  for (const key of ["beforeToAfter", "afterToBefore"] as const) {
    const { at, nearest, maxPx } = metrics[key];
    if (at && nearest && maxPx)
      lines.push(`Trace ${key} from (${at.x}, ${at.y}) to (${nearest.x}, ${nearest.y}), ${maxPx.toFixed(3)} px apart.`);
  }
  lines.push("Inspect both source stills side by side, including regions with identical silhouettes.");
  return lines;
}

async function main(args: string[]): Promise<void> {
  if (args.length !== 2)
    throw new Error("Usage  pnpm inspect:captures <before/record.json> <after/record.json>");
  const before = await capture(args[0]!);
  const after = await capture(args[1]!);
  const match = isHumanCapture(before.record) || isHumanCapture(after.record)
    ? matchHumanCaptures(before, after)
    : matchCaptures(before, after);
  const { missing, pairs } = match;
  const views = [];
  if (pairs.length) {
    const cv = await readOpenCV();
    for (const pair of pairs) {
      try {
        const first = await readCaptureRaster(pair.before, readFile);
        const second = await readCaptureRaster(pair.after, readFile);
        const metrics = measureCapturePair(cv, first, second);
        for (const side of ["before", "after"] as const)
          if (!metrics[side].pixels)
            missing.push(`${pair[side].file} is empty. Check mask selection, visibility and camera framing.`);
        views.push({ ...pair, metrics, findings: findings(metrics) });
      } catch (error) {
        missing.push(`${pair.before.file} and ${pair.after.file} could not be measured. ${message(error)}`);
      }
    }
  }
  process.stdout.write(JSON.stringify({
    views, missing, ...("uncovered" in match ? { uncovered: match.uncovered } : {}),
  }, null, 2) + "\n");
  if (missing.length || !views.length) process.exitCode = 1;
}

main(process.argv.slice(2)).catch((error: unknown) => {
  process.stderr.write(`Capture inspection failed. ${message(error)}\n`);
  process.exitCode = 1;
});
