import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanAuditStatics } from "./measureHumanAuditStatics";

describe("measureHumanAuditStatics", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance held still for 1 s, read at 4 Hz.
  const read = (contacts: IAutoMovieMotionHumanContactWindow[]): IAutoMovieMotionHumanAuditMeasure =>
    measureHumanAuditStatics(auditStanceMotion(body, { contacts }), "a", body, 4);

  test("reads nothing while the feet share the weight around the centre", () => {
    assert.equal(read(auditStanceMotion.plants({ kind: "ground" }, [0.5, 0.5])).value, 0);
  });

  test("reads the centre outside the one sole declared to bear it all", () => {
    const one: IAutoMovieMotionHumanAuditMeasure = read(
      auditStanceMotion.plants({ kind: "ground" }, [1, 0]),
    );
    // Near the midline, at most the hips' half width from the left sole.
    assert.ok(one.value > 0 && one.value < body.measure.hipHalfWidth);
    assert.equal(one.where, "stand leftFoot 1, stand rightFoot 0");
  });

  test("reads nothing without a declared load", () => {
    assert.equal(read(auditStanceMotion.plants()).value, 0);
  });
});
