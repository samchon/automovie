import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanTrunkPoseDistribute } from "./prepareHumanTrunkPoseDistribute";

const distribute = prepareHumanTrunkPoseDistribute([0.5, 0.3, 0.2]);

test("shares an angle by the weights while every share fits its room", () => {
  const shares = distribute(10, [100, 100, 100]);
  assert.ok(nclose(shares[0]!, 5, 1e-12) && nclose(shares[1]!, 3, 1e-12) && nclose(shares[2]!, 2, 1e-12));
});

test("fills a joint whose share overflows and reshares the rest among the others, keeping the sign", () => {
  const shares = distribute(-10, [2, 100, 100]);
  assert.equal(shares[0], -2);
  assert.ok(nclose(shares[1]!, -8 * 0.6, 1e-12) && nclose(shares[2]!, -8 * 0.4, 1e-12));
});

test("stops at the summed room and gives no share to a weightless joint", () => {
  assert.deepEqual(distribute(10, [1, 1, 1]), [1, 1, 1]);
  assert.deepEqual(prepareHumanTrunkPoseDistribute([1, 0])(4, [10, 10]), [4, 0]);
});
