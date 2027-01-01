import assert from "node:assert/strict";

import type { markSites } from "./markSites.ts";

/** The outgoing rate at a completed step is solved before the ordinary target lookup. */
export function landingSolve(code: ReturnType<typeof markSites>): string | undefined {
  const branch = code.find("if (landing && second === cut) {");
  const current = 'const rated = solveSecond(timed, { unit, second, pieces, plan, ...reading, near: entry.value, rated: "right",';
  const previous = current.replace("...reading, ", "");
  const site = code.has(current) ? current : previous;
  const calls = [...code.find(current), ...code.find(previous)];
  if (!branch.length && !calls.length) return undefined;
  assert.equal(branch.length, 1, "Missing or repeated landing branch");
  assert.equal(calls.length, 1, "Missing or repeated landing solve");
  const lookup = code.find("const target: IPosedTarget | undefined = targetAt.get(second);");
  assert.equal(lookup.length, 1, "Missing or repeated span target lookup");
  assert(branch[0]!.end < calls[0]!.start && calls[0]!.end < lookup[0]!.start, "Misplaced landing solve");
  return site;
}
