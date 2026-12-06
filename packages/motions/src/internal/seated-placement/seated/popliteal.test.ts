import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { popliteal } from "./popliteal";

describe("popliteal", () => {
  test("reads the knee joint's height less the thigh's radius", () => {
    // 0.08 m ankle + 0.42 m shank - 0.07 m thigh radius.
    const height: number = popliteal({
      measure: { ankleHeight: 0.08, shank: 0.42, thighRadius: 0.07 },
    });
    assert.ok(Math.abs(height - 0.43) < 1e-12);
  });

  test("rises one for one with the shank and falls with the thigh's radius", () => {
    const base = { ankleHeight: 0.07, shank: 0.4, thighRadius: 0.06 };
    const reference: number = popliteal({ measure: base });
    assert.ok(
      Math.abs(popliteal({ measure: { ...base, shank: 0.45 } }) - reference - 0.05) <
        1e-12,
    );
    assert.ok(
      Math.abs(
        reference - popliteal({ measure: { ...base, thighRadius: 0.08 } }) - 0.02,
      ) < 1e-12,
    );
  });
});
