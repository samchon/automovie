import { inflateRawSync } from "node:zlib";

import type { IMotionRow } from "../IMotionRow.ts";
import { digest } from "./digest.ts";

interface IWitness {
  readonly answer: string;
  readonly events: Readonly<Record<string, readonly string[]>>;
}

/** Locate a failed equality without treating different amounts of work as failures. */
export function compareSessions(base: IMotionRow, head: IMotionRow): readonly string[] {
  if (base.outputHash === head.outputHash || !base.trace || !head.trace) return [];
  const before = unpack(base.trace);
  const after = unpack(head.trace);
  const first = change(JSON.parse(before.answer), JSON.parse(after.answer), "answer");
  const faults = first ? [first] : [];
  for (const kind of new Set([...Object.keys(before.events), ...Object.keys(after.events)])) {
    const left = before.events[kind] ?? [];
    const right = after.events[kind] ?? [];
    let i = 0;
    while (i < left.length && left[i] === right[i]) ++i;
    if (i === left.length && i === right.length) continue;
    const a = left[i];
    const b = right[i];
    const path = kind + "[" + i + "]";
    const prior = i === 0 ? null : summary(left[i - 1]);
    faults.push(JSON.stringify({
      first: change(a && JSON.parse(a), b && JSON.parse(b), path) ?? path,
      prior, base: summary(a), head: summary(b),
      lastBase: left.slice(-2).map(summary), lastHead: right.slice(-2).map(summary),
    }));
  }
  return faults;
}

function unpack(trace: unknown): IWitness {
  const bytes = Buffer.from((trace as { witness: string }).witness, "base64");
  return JSON.parse(inflateRawSync(bytes).toString("utf8"));
}

function summary(record: string | undefined) {
  if (record === undefined) return null;
  const { unit, second, side, success, rounds, ...fields } = JSON.parse(record);
  return {
    unit, second, side, success, rounds, signature: digest(record),
    fields: Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, digest({ value })])),
  };
}

function change(left: unknown, right: unknown, path: string): string | undefined {
  if (Object.is(left, right)) return undefined;
  if (left && right && typeof left === "object" && typeof right === "object"
      && Array.isArray(left) === Array.isArray(right)) {
    const a = Object.keys(left);
    const b = Object.keys(right);
    for (let i = 0; i < Math.max(a.length, b.length); ++i) {
      const key = a[i];
      if (key === undefined || key !== b[i]) {
        const next = b[i];
        return path + " fields " + JSON.stringify([
          key === undefined ? null : [key, Reflect.get(left, key)],
          next === undefined ? null : [next, Reflect.get(right, next)],
        ]);
      }
      const found = change(Reflect.get(left, key), Reflect.get(right, key),
        path + (Array.isArray(left) ? "[" + key + "]" : "." + key));
      if (found) return found;
    }
    return undefined;
  }
  return path + " " + JSON.stringify([left, right]);
}
