import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";

import { digest } from "./digest.ts";

/** Capture only counted trials. The score and solver inputs may change after dispatch. */
export function sessionTrace() {
  const events: Record<string, string[]> = {};
  return {
    record(kind: string, value: unknown): void {
      (events[kind] ??= []).push(describe(value, true));
    },
    finish(answer: unknown, outputHash: string, calls: Readonly<Record<string, number>>) {
      const encoded = describe(answer);
      assert.equal(digest(encoded), outputHash, "The recorded answer must reproduce the full output hash");
      for (const [service, count] of [["check", calls.checkBase], ["solve", calls.solvePose]] as const)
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
        sections, scores,
        witness: deflateRawSync(JSON.stringify({ answer: encoded, events })).toString("base64"),
      };
    },
  };
}

function describe(value: unknown, tracing = false): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (tracing && item instanceof Map) return { $map: [...item] };
    if (tracing && item instanceof Set) return { $set: [...item] };
    if (tracing && ArrayBuffer.isView(item)) return { $view: item.constructor.name, data: { ...item } };
    if (item === undefined) return { $undefined: true };
    if (Object.is(item, -0)) return { $number: "-0" };
    if (typeof item === "number" && !Number.isFinite(item)) return { $number: String(item) };
    return item;
  });
}
