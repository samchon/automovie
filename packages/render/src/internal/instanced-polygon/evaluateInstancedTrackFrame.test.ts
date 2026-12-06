import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateInstancedTrackFrame } from "./evaluateInstancedTrackFrame";

describe("evaluateInstancedTrackFrame", (): void => {
  test("clamps ends and interpolates interior instants on fixed-rate tracks", (): void => {
    const track = { rate: 24, start: 1, frames: 25 };
    assert.deepEqual(evaluateInstancedTrackFrame(track, 0.5), { lower: 0, upper: 1, fraction: 0 });
    assert.deepEqual(evaluateInstancedTrackFrame(track, 1), { lower: 0, upper: 1, fraction: 0 });
    const mid = evaluateInstancedTrackFrame(track, 1 + 1.5 / 24);
    assert.equal(mid.lower, 1);
    assert.equal(mid.upper, 2);
    assert.ok(Math.abs(mid.fraction - 0.5) < 1e-12);
    assert.deepEqual(evaluateInstancedTrackFrame(track, 10), { lower: 24, upper: 24, fraction: 0 });
  });

  test("handles partial last frames when duration ends before the next grid instant", (): void => {
    // 4 frames at 10 Hz: grid frames at 0, 0.1, 0.2 and final partial frame at 0.25.
    const track = { rate: 10, start: 0, frames: 4, duration: 0.25 };
    const beforeTail = evaluateInstancedTrackFrame(track, 0.15);
    assert.equal(beforeTail.lower, 1);
    assert.equal(beforeTail.upper, 2);
    assert.ok(Math.abs(beforeTail.fraction - 0.5) < 1e-12);

    // Halfway across the shortened [0.2, 0.25] interval is 0.225 -> fraction 0.5.
    const inTail = evaluateInstancedTrackFrame(track, 0.225);
    assert.equal(inTail.lower, 2);
    assert.equal(inTail.upper, 3);
    assert.ok(Math.abs(inTail.fraction - 0.5) < 1e-12);

    assert.deepEqual(evaluateInstancedTrackFrame(track, 0.25), { lower: 3, upper: 3, fraction: 0 });
  });
});
