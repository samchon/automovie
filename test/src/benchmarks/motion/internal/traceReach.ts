import { channel } from "node:diagnostics_channel";

import { REACH_CHANNEL } from "./REACH_CHANNEL.ts";
import { countReach } from "./countReach.ts";

/** Observe a single synchronous compilation, including failed and repeated solves. */
export function traceReach<T>(run: () => T) {
  const counts = countReach();
  const receive = (event: unknown): void => counts.record(
    event as Parameters<typeof counts.record>[0],
  );
  const source = channel(REACH_CHANNEL);
  source.subscribe(receive);
  try {
    const value = run();
    return { value, counts: counts.read() };
  } finally {
    source.unsubscribe(receive);
  }
}
