import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { deflateRawSync } from "node:zlib";

import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";
import { digest } from "./digest.ts";
import { stringifyObservation } from "./stringifyObservation.ts";

/** Capture only counted trials. The score and solver inputs may change after dispatch. */
export function sessionTrace() {
  const events: Record<string, string[]> = {};
  const order: string[] = [];
  function record(kind: string, value: unknown): void {
    const encoded = stringifyObservation(value, true);
    (events[kind] ??= []).push(encoded);
    order.push(kind);
    if (kind === "pose-work") {
      const { type, unit, props, version, prior, serial } = value as {
        type: string; unit: string; props: { second: number; side: string; part: unknown };
        version: string; prior: unknown; serial: number;
      };
      record("pose-" + type, {
        ordinal: events[kind]!.length - 1,
        unit,
        second: props.second,
        side: props.side,
        part: props.part,
        version,
        serial,
        prior,
      });
    }
  }
  return {
    record,
    during<T>(run: () => T): T {
      const probe = channel(SESSION_CHANNEL);
      let fault: { cause: unknown } | undefined;
      const receive = (event: unknown) => {
        const { kind, value } = event as { kind: string; value: unknown };
        try {
          record(kind, value);
        } catch (cause) {
          fault ??= { cause };
        }
      };
      probe.subscribe(receive);
      try {
        const result = run();
        if (fault) throw fault.cause;
        return result;
      } finally {
        probe.unsubscribe(receive);
      }
    },
    finish(
      answer: unknown,
      outputHash: string,
      calls: Readonly<Record<string, number>>,
      work?: Readonly<Record<string, number>>,
    ) {
      if (work) {
        for (const type of ["reuse", "execute"])
          assert.equal(events["pose-" + type]?.length ?? 0, work["stagingCompilation.pose." + type] ?? 0, "Missing pose " + type);
        assert.equal(events["pose-input"]?.length ?? 0, events["pose-answer"]?.length ?? 0);
      }
      const encoded = stringifyObservation(answer);
      assert.equal(digest(encoded), outputHash, "The recorded answer must reproduce the full output hash");
      for (
        const [service, count] of
        [["check", calls.checkBase], ["solve", calls.solvePose]] as const
      )
        for (const side of ["in", "out"])
          assert.equal(events[service + "-" + side]?.length ?? 0, count ?? 0);
      const scores = (events["check-out"] ?? []).map((one) => {
        const { unit, success, score, momentum, clearance } = JSON.parse(one);
        return { unit, success, score, momentum, clearance };
      });
      const sections = Object.fromEntries(Object.entries(JSON.parse(encoded) as Record<string, unknown>)
        .map(([name, value]) => [name, digest({ value })]));
      // The comparator runs in a different process. Keep exact witnesses in the
      // row and deflate the repeated poses and pieces after coverage has ended.
      return {
        sections, scores, counts: Object.fromEntries(Object.entries(events).map((
          [kind, rows],
        ) => [kind, rows.length])),
        witness: deflateRawSync(JSON.stringify({ answer: encoded, events, order }), { level: 1 }).toString("base64"),
      };
    },
  };
}
