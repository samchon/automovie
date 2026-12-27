import assert from "node:assert/strict";

import type { readSession } from "./readSession.ts";
import type { sessionTrace } from "./sessionTrace.ts";

/** Pin the readers of each delivered edition until all of them have been replayed after close. */
export function keepSessionReaders() {
  type Delivery = ReturnType<typeof readSession>;
  type Trace = ReturnType<typeof sessionTrace>;
  type Reader = NonNullable<Delivery["read"]>;
  const readers: {
    label: string;
    read: Reader;
    hash: string;
    samples: readonly string[];
  }[] = [];
  return {
    hold(label: string, delivery: Delivery, trace: Trace): void {
      if (!delivery.read) {
        assert.equal(delivery.result.value, null);
        assert.equal(trace.reads("reader").length, 0);
        return;
      }
      assert.ok(delivery.readerHash && trace.reads("reader").length);
      readers.push({ label, read: delivery.read, hash: delivery.readerHash, samples: trace.reads("reader") });
      if (delivery.archive) readers.push({ label: label + "/archive", ...delivery.archive });
    },
    retained(trace: Trace, charge: (ms: number) => void): string | undefined {
      // Keep the original tracking control at every edit, including a failed edit.
      return readers[0]?.read(trace, "retained", (_, ms) => charge(ms));
    },
    closed(trace: Trace, charge: (ms: number) => void) {
      const samples = readers.map(({ label, read, hash, samples }) => {
        trace.record("closed", { label });
        const begin = trace.reads("closed").length;
        const actual = read(trace, "closed", (_, ms) => charge(ms));
        const replay = trace.reads("closed").slice(begin);
        assert.equal(replay.length, samples.length, label + " closed sample count");
        for (const [i, expected] of samples.entries())
          assert.equal(replay[i], expected, label + " closed sample " + i);
        assert.equal(actual, hash, label + " closed digest");
        return { label, hash: actual };
      });
      readers.length = 0;
      return samples;
    },
  };
}
