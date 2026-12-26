import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import type { compileActs } from "./compileActs";
import { drawActs } from "./drawActs";

/** Compile acts as {@link compileActs} does and read what is played. Nothing may be wrong with it. */
export function playActs(props: Parameters<typeof compileActs>[0]): Required<IPlayedActs> {
  const { played, errors } = drawActs(props);
  // One line for each, because the value of a finding at a body is the whole body.
  assert.deepEqual(errors.map(({ kind, path, reason }) => `${kind} at ${path}: ${reason}`), []);
  return played;
}
