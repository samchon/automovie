import type { IAutoMovieStagingGroup, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";

import { findStatement } from "./findStatement";

/**
 * The exclusions of a relation one by one. Those that come `every` pass of a cycle are written for
 * each of its passes as the contract of `every` says: adjacent ones of one cycle take turns, a
 * moment of the cycle means the present pass or the one so many `later`, and beyond the first or
 * the last pass it is the begin or the end of the cycle. It reads moments that are named by their
 * path through the group of the cycle.
 */
export function listedExclusions(
  act: IAutoMovieStagingGroup,
  except: readonly IAutoMovieStagingRelation.IExclusion[],
): readonly IAutoMovieStagingRelation.IExclusion[] {
  const listed: IAutoMovieStagingRelation.IExclusion[] = [];
  for (let next = 0; next < except.length;) {
    const { every } = except[next]!;
    if (every === undefined) {
      listed.push(except[next++]!);
      continue;
    }
    const turns: IAutoMovieStagingRelation.IExclusion[] = [];
    while (except[next]?.every === every) turns.push(except[next++]!);
    // The first step of the path is the label of the act itself.
    const cycle = findStatement(act, `way/${every.slice(every.indexOf("/") + 1)}`, "cycle");
    assert.ok(cycle.until.type === "passes", `${every} is no cycle of passes`);
    const inside = every.slice(0, every.lastIndexOf("/") + 1);
    for (let pass = 0; pass < cycle.until.count; ++pass)
      for (const { every: _every, ...exclusion } of turns)
        listed.push(inPass(exclusion, every, inside, pass, cycle.until.count) as IAutoMovieStagingRelation.IExclusion);
  }
  return listed;
}

function inPass(value: unknown, every: string, inside: string, pass: number, count: number): unknown {
  if (Array.isArray(value)) return value.map((one) => inPass(one, every, inside, pass, count));
  if (typeof value !== "object" || value === null) return value;
  const fields = value as Record<string, unknown>;
  if (fields["type"] === "instant" && fields["pass"] === undefined && String(fields["id"]).startsWith(inside)) {
    const { later = 0, ...named } = fields;
    const index = pass + (later as number);
    if (index >= 0 && index < count) return { ...named, pass: index };
    return { type: "edge", statement: every, side: index < 0 ? "begin" : "end", ...(fields["offset"] === undefined ? {} : { offset: fields["offset"] }) };
  }
  return Object.fromEntries(Object.entries(fields).map(([key, one]) => [key, inPass(one, every, inside, pass, count)]));
}
