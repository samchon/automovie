import { inflateRawSync } from "node:zlib";

import type { IMotionRow } from "../IMotionRow.ts";
import { digest } from "./digest.ts";

/** Locate a failed equality without treating different amounts of work as failures. */
export function compareSessions(
  base: IMotionRow,
  head: IMotionRow,
): readonly string[] {
  const faults: string[] = [];
  const pair = (field: "trace" | "closed") => {
    const left = base[field] as { witness?: string } | undefined;
    const right = head[field] as { witness?: string } | undefined;
    const present = [left?.witness !== undefined, right?.witness !== undefined];
    if (present[0] !== present[1])
      faults.push(field + ".witness present " + JSON.stringify(present));
    return left?.witness === undefined || right?.witness === undefined
      ? null
      : [left.witness, right.witness] as const;
  };
  const trace = pair("trace");
  const closed = pair("closed");
  if (!trace || (base.outputHash === head.outputHash && base.readerHash === head.readerHash &&
    base.retainedReaderHash === head.retainedReaderHash)) return faults;
  const before = unpack(trace[0]);
  const after = unpack(trace[1]);
  const former = JSON.parse(before.answer);
  const latter = JSON.parse(after.answer);
  const first = change(former, latter, "answer");
  if (first) faults.push(first);
  const detail = change(former, latter, "answer", true);
  if (detail && detail !== first) faults.push(detail);
  if (
    base.input.scene === "slides-held" ||
    base.input.scene === "slides-report"
  ) {
    const rates = (answer: IReport & { result?: IReport }) => {
      const statement = (answer?.result ?? answer)?.value?.statements?.[4];
      if (!statement?.answers) return null;
      const keys = statement.answers;
      const rate = (row: typeof keys[number]) => row.part === "lower.rate" ||
        row.part === "upper.rate";
      statement.answers = keys.filter((row) => !rate(row));
      return keys.filter(rate);
    };
    const left = rates(former);
    const right = rates(latter);
    faults.push(
      JSON.stringify({
        rates: [left, right],
        other: change(former, latter, "answer") ?? null,
      }),
    );
  }
  const order = change(before.order, after.order, "order");
  if (order) faults.push(order);
  if (closed) {
    const final = change(
      unpack(closed[0]).events,
      unpack(closed[1]).events,
      "closed",
    );
    if (final) faults.push(final);
  }
  for (
    const kind of
    new Set([...Object.keys(before.events), ...Object.keys(after.events)])
  ) {
    const left = before.events[kind] ?? [];
    const right = after.events[kind] ?? [];
    let i = 0;
    while (i < left.length && left[i] === right[i]) ++i;
    if (i === left.length && i === right.length) continue;
    const a = left[i];
    const b = right[i];
    const path = kind + "[" + i + "]";
    const prior = i === 0 ? null : summary(left[i - 1]);
    const old = a && JSON.parse(a);
    const next = b && JSON.parse(b);
    const first = change(old, next, path) ?? path;
    const pose = (record: typeof old) => record?.props?.near ?? record?.near ??
      record?.answer?.value?.pose ?? record?.solved?.pose ?? record?.pose;
    const difference = change(pose(old), pose(next), path + ".pose");
    const context = (
      one: IWitness,
      event: { ordinal?: number } | undefined,
    ) => {
      const index = kind === "pose-work" ? i : event?.ordinal;
      return index === undefined ? null : sourceOf(one, index);
    };
    faults.push(JSON.stringify({
      first, ...(difference && { pose: difference }),
      prior, base: summary(a), head: summary(b),
      ordinal: [position(before, kind, i), position(after, kind, i)],
      ...((kind === "pose-work" || kind === "pose-reuse" || kind === "pose-execute") &&
        { origin: [context(before, old), context(after, next)] }),
      lastBase: left.slice(-2).map(summary), lastHead: right.slice(-2).map(summary),
    }));
  }
  const a = before.events["check-in"]?.[1];
  const b = after.events["check-in"]?.[1];
  if (a && b && a !== b) {
    const x = JSON.parse(a);
    const y = JSON.parse(b);
    for (const key of ["pieces", "masses"]) {
      const delta = change(x[key], y[key], "check-in[1]." + key);
      if (delta) faults.push(delta);
    }
    for (const key of ["place", "centre", "moment", "force"]) {
      const curve = (row: typeof x) => key === "place"
        ? row.pieces?.[0]?.place
        : key === "centre"
          ? row.masses?.[0]?.centre
          : row.masses?.[0]?.load?.[key];
      const left = curve(x);
      const right = curve(y);
      if (!left || !right) continue;
      const values = (record: typeof x): number[] => Object.values(
        record.coefficients.data,
      );
      const former = values(left);
      const latter = values(right);
      let at = -1;
      let peak = 0;
      if (former.length === latter.length)
        for (let i = 0; i < former.length; ++i) {
          const difference = Math.abs(former[i]! - latter[i]!);
          if (difference > peak) {
            at = i;
            peak = difference;
          }
        }
      faults.push(
        JSON.stringify({
          curve: key,
          times: change(left.times, right.times, "times") ?? null,
          lengths: [former.length, latter.length],
          ...(at >= 0 && { at, peak, values: [former[at], latter[at]] }),
        }),
      );
    }
  }
  return faults;
}

interface IReport {
  readonly value?: {
    readonly statements?: readonly { answers?: { part: string | null }[] }[];
  } | null;
}

interface IWitness {
  readonly answer: string;
  readonly order?: readonly string[];
  readonly events: Readonly<Record<string, readonly string[]>>;
}

/** Positions refer to the original event stream before grouping. */
function position(
  witness: IWitness,
  kind: string,
  index: number,
): number | undefined {
  return witness.order?.findIndex((one) => one === kind && index-- === 0);
}

/** Associate a call only with a still open target and an earlier execution of its own unit and version. */
function sourceOf(witness: IWitness, index: number) {
  const row = witness.events["pose-work"]?.[index];
  if (!row) return null;
  const { version, unit, type } = JSON.parse(row);
  const limit = position(witness, "pose-work", index);
  if (limit === undefined || limit < 0) return null;
  const executed = witness.events["pose-executed"] ?? [];
  let seen = 0;
  let previous = -1;
  let target = -1;
  let open = false;
  for (const event of witness.order!.slice(0, limit)) {
    if (event === "target") {
      ++target;
      open = true;
    } else if (event === "wide") open = false;
    if (event !== "pose-executed" || type !== "reuse") continue;
    const prior = JSON.parse(executed[seen]!);
    if (prior.unit === unit && prior.version === version) previous = seen;
    ++seen;
  }
  return {
    target: open ? summary(witness.events.target?.[target]) : null,
    ...(type === "reuse" && (previous < 0 ? { previous: null } : { previous, execution: summary(executed[previous]) })),
  };
}

function unpack(witness: string): IWitness {
  const bytes = Buffer.from(witness, "base64");
  return JSON.parse(inflateRawSync(bytes).toString("utf8"));
}

function summary(record: string | undefined) {
  if (record === undefined) return null;
  const { unit, second, side, success, rounds, ...fields } = JSON.parse(record);
  const { type, version, props, addresses, columns, part, isMoved, isAsked, isLedAnew, from, to, piece } = fields;
  return {
    unit,
    second,
    side,
    success,
    rounds,
    signature: digest(record),
    type,
    version,
    addresses,
    ordinal: fields.ordinal,
    columns: columns ?? part?.unknowns ?? props?.part?.unknowns,
    narrowed: props && { second: props.second, side: props.side },
    isMoved,
    isAsked,
    isLedAnew,
    from,
    to,
    piece,
    ...(isMoved !== undefined && { asked: fields.asked, violations: fields.violations }),
    ...(fields.wished && { wished: fields.wished }),
    fields: Object.fromEntries(
      Object.entries(fields).map(([name, value]) => [name, digest({ value })]),
    ),
  };
}

function change(
  left: unknown,
  right: unknown,
  path: string,
  contents = false,
): string | undefined {
  if (Object.is(left, right)) return undefined;
  if (left && right && typeof left === "object" && typeof right === "object"
      && Array.isArray(left) === Array.isArray(right)) {
    const a = Object.keys(left).filter((key) => !contents || key !== "digest");
    const b = Object.keys(right).filter((key) => !contents || key !== "digest");
    for (let i = 0; i < Math.max(a.length, b.length); ++i) {
      const key = a[i];
      if (key === undefined || key !== b[i]) {
        const next = b[i];
        return path + " fields " + JSON.stringify([
          key === undefined ? null : [key, Reflect.get(left, key)],
          next === undefined ? null : [next, Reflect.get(right, next)],
        ]);
      }
      const found = change(
        Reflect.get(left, key),
        Reflect.get(right, key),
        path + (Array.isArray(left) ? "[" + key + "]" : "." + key),
        contents,
      );
      if (found) return found;
    }
    return undefined;
  }
  return path + " " + JSON.stringify([left, right]);
}
