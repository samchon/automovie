import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameInspectionShotClock } from "./sameInspectionShotClock";

describe("sameInspectionShotClock", (): void => {
  test("matches two samples of one shot whose shot-local zero falls at the same film time", (): void => {
    assert.equal(
      sameInspectionShotClock({ filmTime: 3, shot: { path: "s1", time: 1 } }, { filmTime: 4.5, shot: { path: "s1", time: 2.5 } }),
      true,
    );
  });

  test("tells apart another shot or a shot replayed from another film time", (): void => {
    assert.equal(
      sameInspectionShotClock({ filmTime: 3, shot: { path: "s1", time: 1 } }, { filmTime: 3, shot: { path: "s2", time: 1 } }),
      false,
    );
    assert.equal(
      sameInspectionShotClock({ filmTime: 3, shot: { path: "s1", time: 1 } }, { filmTime: 8, shot: { path: "s1", time: 1 } }),
      false,
    );
  });

  test("matches two samples without shots, and never one with a shot to one without", (): void => {
    assert.equal(sameInspectionShotClock({ filmTime: 1 }, { filmTime: 9 }), true);
    assert.equal(sameInspectionShotClock({ filmTime: 1, shot: { path: "s1", time: 1 } }, { filmTime: 1 }), false);
    assert.equal(sameInspectionShotClock({ filmTime: 1 }, { filmTime: 1, shot: { path: "s1", time: 1 } }), false);
  });

  test("absorbs the roundoff of subtracting the shot clock, and no more than two epsilon of the largest time", (): void => {
    // 0.3 - 0.1 and 0.7 - 0.5 differ in the last bit but name the same zero.
    assert.equal(
      sameInspectionShotClock({ filmTime: 0.3, shot: { path: "s", time: 0.1 } }, { filmTime: 0.7, shot: { path: "s", time: 0.5 } }),
      true,
    );
    assert.equal(
      sameInspectionShotClock({ filmTime: 1, shot: { path: "s", time: 0 } }, { filmTime: 1 + 4 * Number.EPSILON, shot: { path: "s", time: 0 } }),
      false,
    );
  });
});
