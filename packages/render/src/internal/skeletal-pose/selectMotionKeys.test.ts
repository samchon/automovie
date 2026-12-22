import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { selectMotionKeys } from "./selectMotionKeys";

/** Select keys for a value of one pose number, and list the solved poses. */
function select(
  poses: readonly number[],
  valueOf: (pose: number) => number,
  tolerance: number,
): { keys: { pose: number; value: number }[]; solved: number[] } {
  const solved: number[] = [];
  const keys = selectMotionKeys(
    poses.map((one: number): Float64Array => Float64Array.of(one)),
    (pose: number): number => {
      solved.push(pose);
      return valueOf(poses[pose]!);
    },
    (from, to, share, value): number =>
      Math.abs(value - from - share * (to - from)),
    tolerance,
  );
  return { keys, solved };
}

function range(count: number, of: (i: number) => number): number[] {
  return Array.from({ length: count }, (_: unknown, i: number): number => of(i));
}

describe("selectMotionKeys", (): void => {
  test("solves a held pose at its ends alone", (): void => {
    const { keys, solved } = select(range(400, (): number => 3), Math.exp, 0.01);
    assert.deepEqual(solved, [0, 399]);
    assert.deepEqual(keys.map(({ pose }): number => pose), [0, 399]);
  });

  test("a single pose is one key", (): void => {
    assert.deepEqual(select([2], Math.sqrt, 0).keys, [{ pose: 0, value: Math.sqrt(2) }]);
  });

  test("keeps the turn of a motion that returns", (): void => {
    const poses: number[] = range(101, (i: number): number => (i < 30 ? i : (30 * (100 - i)) / 70));
    const { keys } = select(poses, (x: number): number => 2 * x, 1e-9);
    assert.deepEqual(keys.map(({ pose }): number => pose), [0, 30, 100]);
  });

  test("the lines between the keys stay near the solved values", (): void => {
    const poses: number[] = range(1201, (i: number): number => 2 * Math.sin(i / 160));
    const valueOf = (x: number): number => Math.max(0, x - 1) ** 2;
    const { keys, solved } = select(poses, valueOf, 0.02);
    assert.ok(solved.length < poses.length / 4, `${solved.length} solves`);
    for (let i: number = 0; i < poses.length; ++i) {
      const next: number = Math.max(1, keys.findIndex(({ pose }): boolean => pose >= i));
      const from = keys[next - 1]!;
      const to = keys[next]!;
      const share: number = (i - from.pose) / (to.pose - from.pose);
      const line: number = from.value + share * (to.value - from.value);
      assert.ok(Math.abs(line - valueOf(poses[i]!)) < 0.025, `pose ${i}`);
    }
  });
});
