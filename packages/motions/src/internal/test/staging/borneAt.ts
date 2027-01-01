import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import { findStatement } from "./findStatement";
import { listedExclusions } from "./listedExclusions";
import { numberOf } from "./numberOf";
import { secondsOf } from "./secondsOf";

/**
 * The parts that bear a body from a moment of a declared act on, in the order of their names, as
 * its courses and its repeated passes state them. It plays nothing.
 *
 * @param acts Paths in the act of the courses and of the passes that come again.
 */
export function borneAt(act: IAutoMovieStagingGroup, body: string, acts: readonly string[]): (moment: string) => readonly string[] {
  const spans = acts.flatMap((path) => {
    const way = findStatement(act, `${path}/way`, "group");
    const read = secondsOf(act, `${path}/way`);
    return way.statements.flatMap((one): readonly ISpan[] => {
      if (one.type !== "cycle")
        return spanOf(one.type === "relation" && one.except !== undefined ? { ...one, except: listedExclusions(act, one.except) } : one, body, read);
      assert.ok(one.until.type === "passes");
      const [first, period, count] = [read(one.from), numberOf(one.period.prefers ?? one.period.most), one.until.count];
      assert.ok(Number.isFinite(period) && period > 0, "invalid period");
      const cycle = way.label === undefined ? one.id : `@${way.label}/${one.id}`;
      return Array.from({ length: count }, (_, pass) => one.members.flatMap(({ statements, phase }) => statements.flatMap((inner) => spanOf(inner, body, (reference) =>
        // A contact that lasts into a pass after the last one ends with it.
        reference.type === "instant" ? read({ ...reference, pass: reference.pass ?? pass })
          : first + numberOf(phase) * period + Math.min(pass + shareOf(reference, period, cycle, one.id), count) * period)))).flat();
    });
  });
  const second = secondsOf(act);
  return (moment) => {
    const now: number = second(moment);
    return spans.filter(({ from, to }) => from <= now && now < to).map(({ part }) => part).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  };
}

interface ISpan {
  readonly part: string;
  readonly from: number;
  readonly to: number;
}

function spanOf(statement: IAutoMovieStagingStatement, body: string, read: (reference: IAutoMovieInstantReference) => number): readonly ISpan[] {
  if (statement.type !== "relation") return [];
  const { b, during, except } = statement;
  if (!(b.type === "offset" && b.from.type === "body" && b.from.body === body && b.from.frame)) return [];
  const part: string = b.from.frame;
  const start: number = read(during.from);
  const end: number = during.to === null ? Infinity : read(during.to);
  if (except === undefined || except.length === 0) return [{ part, from: start, to: end }];
  const spans: ISpan[] = [];
  let cursor: number = start;
  for (const cut of except) {
    const cutStart: number = read(cut.from);
    const cutEnd: number = cut.to === null ? Infinity : read(cut.to);
    if (cutStart > cursor) spans.push({ part, from: cursor, to: Math.min(cutStart, end) });
    if (cutEnd > cursor) cursor = cutEnd;
  }
  if (end > cursor) spans.push({ part, from: cursor, to: end });
  return spans;
}

/** Passes from the begin of its own one to a moment that a pass states. */
function shareOf(reference: IAutoMovieInstantReference, period: number, cycle: string, id: string): number {
  if (reference.type === "edge") {
    assert.ok(reference.statement === id || reference.statement === cycle, "edge of a different cycle");
    const offset = numberOf(reference.offset ?? 0);
    assert.ok(Number.isFinite(offset), "nonfinite edge offset");
    return (reference.side === "begin" ? 0 : 1) + offset / period;
  }
  assert.ok(reference.type === "between", "a contact of a pass lies at a share of it");
  const whole = numberOf(reference.of ?? 1);
  assert.ok(Number.isFinite(whole) && whole > 0, "invalid pass total");
  const share = numberOf(reference.share) / whole;
  assert.ok(Number.isFinite(share) && share >= 0 && (share <= 1 || reference.passed !== undefined));
  const begin = shareOf(reference.from, period, cycle, id);
  return begin + share * (shareOf(reference.to, period, cycle, id) - begin);
}
