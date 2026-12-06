import assert from "node:assert/strict";
import { test } from "node:test";

import type { IMotionPreparedValue } from "./IMotionPreparedValue";
import { motionPrepared } from "./motionPrepared";

/** A build counting its calls and returning the call's number. */
function counted(): { build: () => number; calls: () => number } {
  let calls: number = 0;
  return { build: (): number => ++calls, calls: (): number => calls };
}

test("builds at each read until prepared, then returns the prepared value without building", () => {
  const { build, calls } = counted();
  const value: IMotionPreparedValue<number> = motionPrepared(build);
  assert.deepEqual([value.read(), value.read()], [1, 2]);
  assert.equal(value.prepare(), 3);
  assert.deepEqual([value.read(), value.read(), value.read()], [3, 3, 3]);
  assert.equal(calls(), 3);
});

test("builds again after the prepared value is cleared, and prepares afresh", () => {
  const { build } = counted();
  const value: IMotionPreparedValue<number> = motionPrepared(build);
  value.prepare();
  value.clear();
  assert.equal(value.read(), 2);
  assert.equal(value.prepare(), 3);
  assert.equal(value.prepare(), 4);
  assert.equal(value.read(), 4);
});

test("throws the reentry error for a read inside its own build, and recovers after", () => {
  const reentered: Error = new Error("read during its own build");
  let inner: boolean = true;
  const value: IMotionPreparedValue<number> = motionPrepared(
    (): number => (inner ? (inner = false, value.read()) : 7),
    (): Error => reentered,
  );
  assert.throws((): number => value.read(), (error: unknown): boolean => error === reentered);
  assert.equal(value.read(), 7);
});
