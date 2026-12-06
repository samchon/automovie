import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyCameraSubjectBox } from "./copyCameraSubjectBox";

test("admits a zero-width bound and gives each caller its own coordinates", () => {
  const envelope = {
    min: { x: 3, y: 1, z: 5 },
    max: { x: 3, y: 2, z: 6 },
  };
  const first = copyCameraSubjectBox(envelope);
  const second = copyCameraSubjectBox(envelope);
  assert.ok(first !== undefined && second !== undefined);
  assert.deepEqual(first.min.toArray(), [3, 1, 5]);
  assert.deepEqual(first.max.toArray(), [3, 2, 6]);
  first.min.y = -1;
  first.max.z = 20;
  assert.deepEqual(second.min.toArray(), [3, 1, 5]);
  assert.deepEqual(second.max.toArray(), [3, 2, 6]);
  assert.deepEqual(envelope.min, { x: 3, y: 1, z: 5 });
  assert.deepEqual(envelope.max, { x: 3, y: 2, z: 6 });
});

test("rejects a box inverted along any single axis", () => {
  for (const max of [
    { x: -1, y: 1, z: 1 },
    { x: 1, y: -1, z: 1 },
    { x: 1, y: 1, z: -1 },
  ])
    assert.equal(
      copyCameraSubjectBox({ min: { x: 0, y: 0, z: 0 }, max }),
      undefined,
    );
});
