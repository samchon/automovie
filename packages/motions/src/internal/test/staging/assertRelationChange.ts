import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Compare the complete active relation set on each side of a contact change. */
export function assertRelationChange(
  played: Required<IPlayedActs>,
  second: number,
  before: readonly string[],
  after: readonly string[],
): void {
  for (const [side, expected] of [["left", before], ["right", after]] as const) {
    const indices = played.reader.read({ second, side }).relations;
    const ids = Array.from(indices, (i) => played.motion.relations[i]!.statement.path.join("/"));
    assert.deepEqual(ids.sort(), [...expected].sort(), `active relations at ${second} s from the ${side}`);
  }
}
