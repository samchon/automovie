import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseParting } from "./ILooseParting";
import { aimAtParting } from "./aimAtParting";

const FINEST: number = 1 / 1_024;

/** Follow a load that grows from 0 to 1 second as a step does, and count the tries behind the first one. */
function follow(load: (second: number) => number, knowsBegin: boolean): { readonly begin: number; readonly end: number; readonly tries: number } {
  let begin: number = 0;
  let loaded: number = knowsBegin ? load(0) : NaN;
  let parting: ILooseParting = { second: 1, loaded: load(1), isSlow: false };
  for (let tries: number = 1; ; ++tries) {
    assert.ok(tries < 100);
    const open: number = parting.second - begin;
    const end: number = aimAtParting(begin, loaded, parting, FINEST);
    assert.ok(end > begin && end <= parting.second);
    const now: number = load(end);
    if (now > 1) {
      if (end - begin <= FINEST) return { begin, end, tries };
      parting = { second: end, loaded: now, isSlow: end - begin > open / 2 };
    } else {
      parting = { ...parting, isSlow: end - begin < open / 2 };
      [begin, loaded] = [end, now];
    }
  }
}

test("an even load is found to part in two or three steps", () => {
  for (const at of [0.03, 0.25, 0.5, 0.71, 0.97]) {
    const { begin, end, tries } = follow((second) => second / at, true);
    assert.ok(begin <= at && end >= at && end - begin <= FINEST, `${begin} to ${end} around ${at}`);
    // Halving takes 10 steps to a share of 1/1024.
    assert.ok(tries <= 3, `${tries} steps for ${at}`);
  }
});

test("no course of a load needs more than twice the steps of halving", () => {
  for (const at of [0.03, 0.25, 0.5, 0.71, 0.97])
    for (const power of [1 / 8, 1 / 2, 2, 8, 32])
      for (const knowsBegin of [true, false]) {
        const { begin, end, tries } = follow((second) => (second / at) ** power, knowsBegin);
        assert.ok(begin <= at && end >= at && end - begin <= FINEST);
        assert.ok(tries <= 20, `${tries} steps for ${at} and the power ${power}`);
      }
});
