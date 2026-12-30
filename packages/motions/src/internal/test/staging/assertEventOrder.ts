import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Read named instants in playback order, including ties. */
export function assertEventOrder(played: IPlayedActs, names: readonly string[]): void {
  const selected = new Set(names);
  const events = played.motion.events.filter(({ kind, statement }) => kind === "instant" && selected.has(statement.path.join("/")));
  assert.deepEqual(events.map(({ statement }) => statement.path.join("/")), names);
  for (const [i, event] of events.entries()) {
    assert.ok(i === 0 || event.second >= events[i - 1]!.second, names[i]);
    assert.equal(event.second, played.second(names[i]!), names[i]);
  }
}
