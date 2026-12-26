import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import type { compileActs } from "./compileActs";
import { drawActs } from "./drawActs";

/** Compile acts as {@link compileActs} does and read what is played. Nothing may be wrong with it. */
export function playActs(props: Parameters<typeof compileActs>[0]): Required<IPlayedActs> {
  const { played, errors } = drawActs(props);
  assert.deepEqual(errors, []);
  return played;
}
