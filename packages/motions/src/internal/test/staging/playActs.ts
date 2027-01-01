import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import type { compileActs } from "./compileActs";
import { drawActs } from "./drawActs";
import { traceActFailure } from "./traceActFailure";
import { stageWork } from "./stageWork";

/** Compile acts as {@link compileActs} does and read what is played. Nothing may be wrong with it. */
export function playActs(
  props: Parameters<typeof compileActs>[0],
  details?: (played: Required<IPlayedActs>) => string,
): Required<IPlayedActs> {
  const drawn = drawActs(props);
  assert.deepEqual(actFailures(drawn, details), []);
  return drawn.played;
}

/** Retain the same findings and diagnostic reads when checking a failed play alongside its motion. */
export function actFailures(
  { played, errors }: ReturnType<typeof drawActs>,
  details?: (played: Required<IPlayedActs>) => string,
): string[] {
  // One line for each, because the value of a finding at a body is the whole body.
  const lines = errors.map(({ kind, path, reason }) => `${kind} at ${path}: ${reason}`);
  if (lines.length) {
    stageWork.current()?.mark("diagnostic");
    lines.push(traceActFailure(played));
    if (details) {
      stageWork.current()?.mark("details");
      lines.push(details(played));
    }
    stageWork.current()?.mark("assertions");
  }
  return lines;
}
