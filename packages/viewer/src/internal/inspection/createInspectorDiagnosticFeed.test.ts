import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IInspectorDiagnosticFeed } from "./IInspectorDiagnosticFeed";
import { createInspectorDiagnosticFeed } from "./createInspectorDiagnosticFeed";

test("tells the current readers of each new packet and of its clearing", (): void => {
  const feed: IInspectorDiagnosticFeed = createInspectorDiagnosticFeed();
  const packet: IAutoMovieInspectionDiagnostics = {
    scope: "shot",
    time: { filmTime: 1 },
    findings: [],
    coverage: [],
  };
  const read: (IAutoMovieInspectionDiagnostics | null)[] = [];
  const release: () => void = feed.subscribe((): void => {
    read.push(feed.getSnapshot());
  });
  assert.equal(feed.getSnapshot(), null);
  feed.publish(packet);
  feed.publish(packet);
  feed.publish(null);
  assert.deepEqual(read, [packet, null]);
  release();
  feed.publish(packet);
  assert.equal(read.length, 2);
  assert.equal(feed.getSnapshot(), packet);
});
