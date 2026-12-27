import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { deflateRawSync } from "node:zlib";

import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";
import { SESSION_OBSERVATIONS } from "./SESSION_OBSERVATIONS.ts";
import { digest } from "./digest.ts";
import { stringifyObservation } from "./stringifyObservation.ts";

/** Capture public results in every trial and internal events only while subscribed. The score and solver inputs may change after dispatch. */
export function sessionTrace() {
  const events: Record<string, string[]> = Object.create(null);
  const order: string[] = [];
  const inputs = new Map<string, number>();
  function poseInput(value: unknown): unknown {
    if (typeof value !== "object" || value === null) return value;
    const projected = { ...value } as Record<string, unknown>;
    for (const name of ["props", "asked"]) {
      const item = projected[name];
      if (!item || typeof item !== "object" || !("staging" in item)) continue;
      const { staging, ...fields } = item;
      const encoded = stringifyObservation(staging, true);
      let index = inputs.get(encoded);
      if (index === undefined) {
        index = inputs.size;
        inputs.set(encoded, index);
      }
      projected[name] = { ...fields, stagingIndex: index };
    }
    return projected;
  }
  function append(kind: string, encoded: string): void {
    (events[kind] ??= []).push(encoded);
    order.push(kind);
  }
  function record(kind: string, value: unknown): void {
    const diagnostic = !SESSION_OBSERVATIONS.has(kind);
    append(kind, stringifyObservation(kind.startsWith("pose-") ? poseInput(value) : value, diagnostic));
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
    // The value has its own reference numbering. Never revisit a borrowed view.
    recordRead(kind: string, second: number, side: string, encoded: string): void {
      append(kind, '{"second":' + stringifyObservation(second) + ',"side":' + JSON.stringify(side) +
        ',"value":' + encoded + '}');
    },
    reads(kind: string): readonly string[] {
      return events[kind] ?? [];
    },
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
        assert.equal((work["ranges.enclose"] ?? 0) + (work["ranges.boundOrders"] ?? 0),
          (work["ranges.raw"] ?? 0) + (work["ranges.boundRaw"] ?? 0) +
          (work["ranges.hit"] ?? 0) + (work["ranges.open"] ?? 0),
          "Every cubic enclosure needs an evaluation, a reused range or an open result");
        assert((work["ranges.hit"] ?? 0) <= (work["ranges.lookup"] ?? 0), "Missing cubic evidence lookup");
        for (const type of ["reuse", "execute", "verify", "evict"])
          assert.equal(events["pose-" + type]?.length ?? 0, work["stagingCompilation.pose." + type] ?? 0, "Missing pose " + type);
        assert.equal(events["pose-input"]?.length ?? 0, events["pose-answer"]?.length ?? 0);
        assert.equal(events["pose-input"]?.length ?? 0, work["pose.lookup"] ?? 0);
        assert.equal(events["pose-supplied"]?.length ?? 0, work["pose.supplied"] ?? 0);
        assert.equal(events["pose-bound"]?.length ?? 0, work["pose.bound"] ?? 0);
        assert.equal(events["pose-custom"]?.length ?? 0, work["pose.custom"] ?? 0);
        assert.equal(events.component?.length ?? 0, work["components.visited"] ?? 0);
        assert.equal(work["components.visited"] ?? 0,
          (work["components.scalar"] ?? 0) + (work["components.repeated"] ?? 0) +
          (work["components.narrowed"] ?? 0) + (work["components.carryFailed"] ?? 0),
          "Every ordered component needs a dispatch result");
        assert.equal(events.target?.length ?? 0, work["components.narrowed"] ?? 0);
        assert.equal(events["target-failed"]?.length ?? 0, work["components.solveFailed"] ?? 0);
        assert.equal(events.target?.length ?? 0,
          (events.wide?.length ?? 0) + (events["target-failed"]?.length ?? 0),
          "Every narrowed component needs a widened answer or a failure");
        for (const [kind, count, height, width] of [
          ["pose-state", "pose.evaluations", "pose.rows", "pose.columns"],
          ["pose-block", "pose.blocks", "pose.activeRows", "pose.activeColumns"],
        ] as const) {
          const records = events[kind] ?? [];
          assert.equal(records.length, work[count] ?? 0, count);
          let rows = 0;
          let columns = 0;
          let elements = 0;
          for (const event of records) {
            const size = JSON.parse(event);
            rows += size.rows;
            columns += size.columns;
            elements += size.rows * size.rows;
          }
          assert.equal(rows, work[height] ?? 0, height);
          assert.equal(columns, work[width] ?? 0, width);
          if (kind === "pose-block") assert.equal(elements, work["pose.gramElements"] ?? 0, "pose.gramElements");
        }
        assert.equal(events["pose-supplied"]?.length ?? 0, events["pose-returned"]?.length ?? 0);
        assert.equal(events["pose-supplied"]?.length ?? 0,
          (events["pose-input"]?.length ?? 0) + (events["pose-custom"]?.length ?? 0),
          "Every supplied pose must take the recorded or custom route");
        assert.equal(events["pose-custom"]?.length ?? 0, work["stagingCompilation.pose.service"] ?? 0);
        assert.equal(events["pose-bound"]?.length ?? 0, events["pose-widened"]?.length ?? 0);
        assert.equal(events["pose-local"]?.length ?? 0, work["pose.localHit"] ?? 0);
        assert.equal(events["pose-solving"]?.length ?? 0, work["pose.solve"] ?? 0);
        assert.equal(events["pose-executed"]?.length ?? 0, work["stagingCompilation.pose.execute"] ?? 0);
        assert.equal(events["component-hit"]?.length ?? 0, work["components.hit"] ?? 0);
      }
      const encoded = stringifyObservation(answer);
      const checksum = typeof answer === "string" || ArrayBuffer.isView(answer) ? digest(answer) : digest(encoded);
      assert.equal(checksum, outputHash, "The recorded answer must reproduce the full output hash");
      for (
        const [service, count] of
        [["check", calls.checkBase], ["solve", calls.solvePose]] as const
      )
        for (const side of ["in", "out"])
          assert.equal(events[service + "-" + side]?.length ?? 0, count ?? 0);
      if (calls.attempts !== undefined) {
        assert.equal(calls.attempts, calls.solvePose);
        for (const kind of ["solve-context", "solved-context", "rate-links"])
          assert.equal(events[kind]?.length ?? 0, calls.solvePose, kind);
        assert.equal(events["checked-context"]?.length ?? 0, calls.checkBase, "checked-context");
        assert.equal(events.rounds?.length, 1, "rounds");
      }
      const scores = (events["check-out"] ?? []).map((one) => {
        const { unit, success, score, momentum, clearance } = JSON.parse(one);
        return { unit, success, score, momentum, clearance };
      });
      const sections = Object.fromEntries(Object.entries(JSON.parse(encoded) ?? {})
        .map(([name, value]) => [name, digest({ value })]));
      // The comparator runs in a different process. Keep exact witnesses in the
      // row and deflate the repeated poses and pieces after coverage has ended.
      return {
        sections, scores, counts: Object.fromEntries(Object.entries(events).map((
          [kind, rows],
        ) => [kind, rows.length])),
        witness: deflateRawSync(JSON.stringify({ answer: encoded, events, order, inputs: [...inputs.keys()] }),
          { level: 1 }).toString("base64"),
      };
    },
  };
}
