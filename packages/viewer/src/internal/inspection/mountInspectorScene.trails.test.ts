import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieViewerInspectorPlayhead } from "../../index";
import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import { mountInspectorScene } from "./mountInspectorScene";
import { readInspectorAddress } from "./readInspectorAddress";

/*
 * A trail of 0.5 s about 1 s with two ticks is read at 0.5, 1 and 1.5 s. A window of
 * another size draws the same second again, so only the drawn second is sought.
 */
test("a window of another size draws a standing trail again without reading it", async (): Promise<void> => {
  const host = new InspectorMountRecording.Host();
  const subject = new InspectorMountRecording.Subject(2);
  const report = new InspectorMountRecording.Report();
  const reads: number[] = [];
  const mounted = mountInspectorScene({
    name: "gearbox",
    subject: {
      create: async (): Promise<IAutoMovieRenderDrawScene> => {
        void subject.create();
        await subject.arrive();
        return Object.assign(subject.instance!, {
          motionTrails: {
            channels: [{
              owner: "the test", path: "hero", id: "second", label: "Second read", unit: "s", type: "scalar" as const,
              read: ({ time }: { readonly time: { readonly filmTime: number } }): number => {
                reads.push(time.filmTime);
                return time.filmTime;
              },
            }],
          },
        });
      },
    },
    request: readInspectorAddress("at=1&trail=hero&reach=.5&ticks=2&marks=trail"),
    playhead: new AutoMovieViewerInspectorPlayhead(),
    host,
    report,
  });
  try {
    for (let i: number = 0; i < 4; ++i) await host.run(16 * i);
    assert.equal(reads.length, 3);
    const legend = report.legends.at(-1);
    assert.equal(legend?.[0]?.label, "trail");
    const { renders } = host.renderers[0]!;
    subject.instance!.seeks.length = 0;
    host.width = 800;
    for (let i: number = 4; i < 8; ++i) await host.run(16 * i);
    assert.ok(host.renderers[0]!.renders > renders);
    assert.equal(reads.length, 3);
    assert.ok(subject.instance!.seeks.every((second) => second === 1));
    assert.deepEqual(report.legends.at(-1), legend);
    assert.deepEqual([report.errors, report.refusals], [[], []]);
  } finally {
    mounted.dispose();
  }
});
