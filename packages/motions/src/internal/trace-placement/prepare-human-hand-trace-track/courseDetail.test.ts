import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { courseDetail } from "./courseDetail";

test("reports the residual and depth in micrometres and the course in milliseconds", () => {
  assert.equal(
    courseDetail({
      delta: { x: 1e-6, y: 2.5e-6, z: -3e-6 },
      depth: 5e-7,
      slip: 0.0015,
      span: 0.25,
    }),
    " (path-frame residual [1.000, 2.500, -3.000]  micrometres; depth 0.500  micrometres; course offset 1.5000 ms in a 250.0000 ms span)",
  );
});
