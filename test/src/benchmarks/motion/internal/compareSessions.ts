import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";

import type { IMotionRow } from "../IMotionRow.ts";
import { SESSION_OBSERVATIONS } from "./SESSION_OBSERVATIONS.ts";
import { digest } from "./digest.ts";

/** Locate a failed equality without treating different amounts of work as failures. */
export function compareSessions(
  base: IMotionRow,
  head: IMotionRow,
  phase: "all" | "fresh" | "reader" | "retained" | "closed" = "all",
): readonly string[] {
  const faults: string[] = [];
  if (phase === "all")
    for (const row of [base, head])
      if (Array.isArray(row.parity)) faults.push(...row.parity);
  const pair = (field: "trace" | "closed") => {
    const left = base[field] as { witness?: string } | undefined;
    const right = head[field] as { witness?: string } | undefined;
    const present = [left?.witness !== undefined, right?.witness !== undefined];
    if (present[0] !== present[1])
      faults.push(field + ".witness present " + JSON.stringify(present));
    if (!present[0] && !present[1] && (left !== undefined || right !== undefined))
      faults.push("missing " + field + ".witness");
    return left?.witness === undefined || right?.witness === undefined
      ? null
      : [left.witness, right.witness] as const;
  };
  const trace = pair("trace");
  if (!trace && !faults.length) faults.push("missing session witnesses on both versions");
  const closed = phase === "all" ? pair("closed") : null;
  const prefix = JSON.stringify({ scene: head.input.scene, request: head.case,
    ...(phase !== "all" && { reference: base.case }) });
  function afterClose(): void {
    if (!closed) return;
    const left = unpack(closed[0]);
    const right = unpack(closed[1]);
    const answer = JSON.parse(left.answer);
    const final = orderedReads(left, right, "closed") ??
      change(answer, JSON.parse(right.answer), "closed.answer") ??
      closedReads(left, answer);
    if (final) faults.push(prefix + " " + final);
  }
  if (!trace) {
    afterClose();
    return faults;
  }
  const before = unpack(trace[0]);
  const after = unpack(trace[1]);
  if (phase === "reader" || phase === "retained" || phase === "closed") {
    const expected = { ...before, events: { [phase]: before.events.reader ?? [] } };
    if (!expected.events[phase]?.length && !after.events[phase]?.length)
      return [prefix + " missing samples on both sides of " + phase];
    const fault = firstRead(expected, after, phase);
    return fault ? [prefix + " " + fault] : [];
  }
  const former = JSON.parse(before.answer);
  const latter = JSON.parse(after.answer);
  if ((base.storeState !== undefined || head.storeState !== undefined) &&
      (before.events.input?.length !== 1 || after.events.input?.length !== 1))
    faults.push(prefix + " expected one forced input");
  const first = firstRead(before, after, "input") ?? firstRead(before, after, "publication") ??
    change(former, latter, "answer");
  const read = orderedReads(before, after, phase);
  if (first || read) faults.push(prefix + " " + (first ?? read));
  if (first) faults.push(first);
  if (read) faults.push(read);
  afterClose();
  // Internal calls are evidence about a divergence, never part of parity.
  if (!faults.length || phase !== "all" || (!first && !read)) return faults;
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
    const formerCopy = structuredClone(former);
    const latterCopy = structuredClone(latter);
    const left = rates(formerCopy);
    const right = rates(latterCopy);
    faults.push(
      JSON.stringify({
        rates: [left, right],
        other: change(formerCopy, latterCopy, "answer") ?? null,
      }),
    );
  }
  const order = change(before.order, after.order, "order");
  if (order) faults.push(order);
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
    const old = a && expand(before, a);
    const next = b && expand(after, b);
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
      if (!left?.coefficients?.data || !right?.coefficients?.data) continue;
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
  readonly inputs?: readonly string[];
}

/** Equal traces can both lose a replay. Check the shared stream against the receipt for each reader. */
function closedReads(witness: IWitness, answer: unknown): string | undefined {
  if (!Array.isArray(answer)) return "missing closed.answer reader list";
  const events = witness.events.closed ?? [];
  let cursor = 0;
  for (const [index, reader] of answer.entries()) {
    const field = "closed.answer[" + index + "]";
    if (typeof reader?.label !== "string" || typeof reader.hash !== "string")
      return field + " missing reader label or hash";
    const path = field + " " + reader.label;
    const marker = events[cursor];
    if (marker === undefined || JSON.parse(marker)?.label !== reader.label)
      return path + " expected label at closed[" + cursor + "]";
    ++cursor;
    const start = cursor;
    const hash = createHash("sha256").update("[");
    while (cursor < events.length) {
      const point = JSON.parse(events[cursor]!);
      if (point?.label !== undefined) break;
      if (point === null || typeof point !== "object" || !Object.hasOwn(point, "second") ||
          (point.side !== "left" && point.side !== "right") || !Object.hasOwn(point, "value"))
        return path + " invalid sample at closed[" + cursor + "]";
      // These are already encoded observations. Running stringifyObservation
      // again would escape the tags for borrowed views and special numbers.
      if (cursor !== start) hash.update(",");
      hash.update(JSON.stringify(point.value));
      ++cursor;
    }
    if (cursor === start) return path + " missing closed samples";
    if (hash.update("]").digest("hex") !== reader.hash)
      return path + " closed sample digest differs";
  }
  if (cursor < events.length) return "unexpected replay at closed[" + cursor + "]";
  return undefined;
}

/** Follow the actual order of the public reads. A fresh control need not read a prior reader or an archive. */
function orderedReads(before: IWitness, after: IWitness, phase: "all" | "fresh" | "closed"): string | undefined {
  const observable = (kind: string) => SESSION_OBSERVATIONS.has(kind) &&
    (phase !== "fresh" || (kind !== "archive" && kind !== "retained"));
  const left = before.order?.filter(observable);
  const right = after.order?.filter(observable);
  if (!left || !right) return "missing order of public observations";
  const seen = new Map<string, number>();
  for (let i = 0; i < Math.max(left.length, right.length); ++i) {
    const kind = left[i];
    if (kind === undefined || kind !== right[i])
      return change(left, right, phase + ".observations");
    const index = seen.get(kind) ?? 0;
    const a = before.events[kind]?.[index];
    const b = after.events[kind]?.[index];
    if (a === undefined || b === undefined)
      return "missing " + kind + "[" + index + "] in recorded order";
    if (a !== b) return firstRead(before, after, kind);
    seen.set(kind, index + 1);
  }
  for (const kind of SESSION_OBSERVATIONS) {
    if (!observable(kind)) continue;
    for (const witness of [before, after])
      if ((witness.events[kind]?.length ?? 0) !== (seen.get(kind) ?? 0))
        return "unlisted " + kind + " observation";
  }
  return undefined;
}

/** Interned staging numbers apply only to their own trace. Recover the actual inputs for diagnosis. */
function expand(witness: IWitness, record: string) {
  const item = JSON.parse(record);
  for (const name of ["asked", "props"]) {
    const fields = item?.[name];
    const encoded = witness.inputs?.[fields?.stagingIndex];
    if (encoded !== undefined) {
      delete fields.stagingIndex;
      fields.staging = JSON.parse(encoded);
    }
  }
  return item;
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
    } else if (event === "wide" || event === "target-failed") open = false;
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
  const { unit, second, side, success, rounds, ...fields } = JSON.parse(record) ?? {};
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

/** Witnesses use canonical base64. One four-character group holds at most three bytes. */
function byteChange(a: string, b: string, path: string): string | undefined {
  if (a === b) return undefined;
  const common = Math.min(a.length, b.length);
  let at = 0;
  while (at < common && a.charCodeAt(at) === b.charCodeAt(at)) ++at;
  const group = Math.floor(at / 4);
  const read = (text: string) => Buffer.from(text.slice(group * 4, group * 4 + 4), "base64");
  const before = read(a);
  const after = read(b);
  for (let i = 0; i < Math.max(before.length, after.length); ++i) {
    if (before[i] === after[i]) continue;
    const first = change(before[i], after[i], path + ".bytes[" + (group * 3 + i) + "]");
    const lengths = [Buffer.byteLength(a, "base64"), Buffer.byteLength(b, "base64")];
    return first + " lengths " + JSON.stringify(lengths) +
      " base64 digests " + JSON.stringify([digest(a), digest(b)]);
  }
  // A noncanonical spelling still differs as a stored observation.
  return undefined;
}

/** Keep a missing buffer identifiable without copying all its bytes into the error. */
function describeChange(values: unknown[]): string {
  return JSON.stringify(values, (_key, value: unknown) => {
    if (!value || typeof value !== "object") return value;
    if (Object.hasOwn(value, "$view")) {
      // The backing bytes, type and extent identify the view without printing every element.
      const { data: _data, ...view } = value as { data: unknown };
      return view;
    }
    if (!Object.hasOwn(value, "$buffer")) return value;
    const bytes = Reflect.get(value, "bytes");
    if (typeof bytes !== "string") return value;
    return {
      $buffer: Reflect.get(value, "$buffer"),
      byteLength: Buffer.byteLength(bytes, "base64"),
      base64Digest: digest(bytes),
    };
  });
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
    if (Object.hasOwn(left, "$buffer") && Object.hasOwn(right, "$buffer") &&
        Reflect.get(left, "$buffer") === Reflect.get(right, "$buffer")) {
      const difference = byteChange(Reflect.get(left, "bytes"), Reflect.get(right, "bytes"), path);
      if (difference) return difference;
    }
    const a = Object.keys(left).filter((key) => !contents || key !== "digest");
    const b = Object.keys(right).filter((key) => !contents || key !== "digest");
    for (let i = 0; i < Math.max(a.length, b.length); ++i) {
      const key = a[i];
      if (key === undefined || key !== b[i]) {
        const next = b[i];
        return path + " fields " + describeChange([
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
  // Encoded undefined is a tagged object. A missing observation has no
  // encoded value at all, and must never be printed as a public null.
  return path + " " + describeChange([
    left === undefined ? { $missing: true } : left,
    right === undefined ? { $missing: true } : right,
  ]);
}

/** Retain the request coordinates even if only a single value differs. */
function firstRead(before: IWitness, after: IWitness, kind: string): string | undefined {
  const left = before.events[kind] ?? [];
  const right = after.events[kind] ?? [];
  for (let i = 0; i < Math.max(left.length, right.length); ++i) {
    if (left[i] === right[i]) continue;
    const a = left[i] === undefined ? undefined : JSON.parse(left[i]!);
    const b = right[i] === undefined ? undefined : JSON.parse(right[i]!);
    const point = a ?? b;
    const detail = change(a, b, kind + "[" + i + "]")!;
    const body = /\.bodies\[(\d+)\]/u.exec(detail);
    const coordinate = /\.(values|rates|frames|velocities)\.data\.(\d+)/u.exec(detail);
    return JSON.stringify({
      phase: kind, second: point?.second, side: point?.side,
      ...(body && { body: Number(body[1]) }),
      ...(coordinate && { field: coordinate[1], coordinate: Number(coordinate[2]) }),
    }) + " " + detail;
  }
  return undefined;
}
