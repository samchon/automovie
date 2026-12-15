import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePickUpPeak } from "./preparePickUpPeak";

test("one derivative per distinct pickup polynomial across interleaved trials", (): void => {
  const read: ReturnType<typeof preparePickUpPeak> = preparePickUpPeak();
  let derivatives: number = 0;
  function count(row: number[]): number[] {
    return new Proxy(row, {
      get(target: number[], key: string | symbol, receiver: unknown): unknown {
        if (key === "slice") ++derivatives;
        return Reflect.get(target, key, receiver);
      },
    });
  }
  const row: number[] = count([0, 4, -4]);
  assert.ok(nclose(read(row), 1, 0));
  row[1] = 8;
  assert.ok(nclose(read(row), 4, 0));
  assert.ok(nclose(read(count([0, 4, -4])), 1, 0));
  row[1] = 4;
  assert.ok(nclose(read(row), 1, 0));
  assert.equal(derivatives, 2);
  row[0] = -0;
  assert.ok(nclose(read(row), 1, 0));
  assert.equal(derivatives, 3);
  assert.ok(nclose(preparePickUpPeak()(row), 1, 0));
  assert.equal(derivatives, 4);
});
