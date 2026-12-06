import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { certifiedSign } from "./certifiedSign";

test("signs a determinant beyond sixteen machine epsilons of its magnitude", () => {
  assert.equal(certifiedSign(1, 1), 1);
  assert.equal(certifiedSign(-1, 1), -1);
  assert.equal(certifiedSign(17 * Number.EPSILON, 1), 1);
  assert.equal(certifiedSign(-17 * Number.EPSILON, 1), -1);
});

test("leaves a determinant within its rounding bound, or a subnormal magnitude, uncertified", () => {
  assert.equal(certifiedSign(16 * Number.EPSILON, 1), 0);
  assert.equal(certifiedSign(0, 1), 0);
  assert.equal(certifiedSign(1, 2 ** -971), 0);
  assert.equal(certifiedSign(2 ** -900, 2 ** -970), 1);
});
