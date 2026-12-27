import assert from "node:assert/strict";
import { test } from "vitest";

import { compileTestProduction } from "../test/engine/compileTestProduction";
import { lowerFilmEventSound } from "./lowerFilmEventSound";

test("places a retained event only on the incoming side at 30000/1001 fps", (): void => {
  const cut: number = 7 / (30_000 / 1001);
  const source = {
    shot: "knock",
    events: [{ id: "tap", seconds: cut }],
  } as const;
  const prepared = lowerFilmEventSound(compileTestProduction([
    { ...source, duration: cut },
    { ...source, start: cut, duration: 1.001 - cut },
  ], { numerator: 30_000, denominator: 1001 }));
  assert(prepared.success);
  assert.deepEqual(prepared.value.events.map(({ id, frame }) => [id, frame]),
    [["1:knock:tap", 7]]);
});
