import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { labelComponents } from "./labelComponents";

/** Directed grip counts from `[gripper, gripped]` pairs over `size` members. */
function directed(
  size: number,
  pairs: readonly (readonly [number, number])[],
): Map<number, number>[] {
  const edges: Map<number, number>[] = Array.from(
    { length: size },
    (): Map<number, number> => new Map(),
  );
  for (const [gripper, gripped] of pairs)
    edges[gripper]!.set(gripped, (edges[gripper]!.get(gripped) ?? 0) + 1);
  return edges;
}

test("labels a reciprocal pair by its code-unit-sorted subjects and leaves a one-way grip bare", () => {
  const members = [{ subject: "a" }, { subject: "A" }, { subject: "Z" }, { subject: "b" }];
  const labels = labelComponents(
    directed(4, [
      [0, 1],
      [1, 0],
      [3, 2],
    ]),
    members,
  );
  assert.deepEqual(
    members.map((_, place) => labels[place]),
    ["grip:A,a", "grip:A,a", undefined, undefined],
  );
});

test("joins a reciprocal bridge into one component and skips its one-way spur", () => {
  const members = [{ subject: "a" }, { subject: "A" }, { subject: "Z" }, { subject: "b" }];
  const labels = labelComponents(
    directed(4, [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
      [3, 2],
    ]),
    members,
  );
  assert.deepEqual(
    members.map((_, place) => labels[place]),
    ["grip:A,Z,a", "grip:A,Z,a", "grip:A,Z,a", undefined],
  );
});

test("reads each component member's subject once and no lone member's", () => {
  let reads: number = 0;
  const members = ["p", "q", "r", "s", "t"].map((subject: string) => ({
    get subject(): string {
      ++reads;
      return subject;
    },
  }));
  const labels = labelComponents(
    directed(5, [
      [0, 1],
      [1, 0],
      [2, 3],
      [3, 2],
      [4, 0],
    ]),
    members,
  );
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((place) => labels[place]),
    ["grip:p,q", "grip:p,q", "grip:r,s", "grip:r,s", undefined],
  );
  assert.equal(reads, 4);
});
