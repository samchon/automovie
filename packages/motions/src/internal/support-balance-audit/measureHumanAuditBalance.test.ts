import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanAuditBalance } from "./measureHumanAuditBalance";

describe("measureHumanAuditBalance", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance for 1 s, both feet planted, read at 4 Hz.
  const read = (physical: boolean, lean: boolean): IAutoMovieMotionHumanAuditMeasure =>
    measureHumanAuditBalance(
      auditStanceMotion(body, {
        physical,
        contacts: auditStanceMotion.plants(),
        ...(lean ? { pose: leaned } : {}),
      }),
      "a",
      body,
      4,
    );

  test("reads nothing while the centre stays over the feet", () => {
    assert.equal(read(true, false).value, 0);
  });

  test("reads the excursion of a centre carried beyond the feet", () => {
    const forward: IAutoMovieMotionHumanAuditMeasure = read(true, true);
    assert.ok(forward.value > 0 && forward.value < LEAN - body.measure.footLength / 4);
  });

  test("reads nothing in an action whose balance it does not judge", () => {
    assert.equal(read(false, true).value, 0);
  });
});

/** How far the body above the feet is carried forward, metres. */
const LEAN: number = 0.5;

/** Carry every bone but the feet and toes forward by {@link LEAN}. */
function leaned(still: IAutoMovieResolvedBones): IAutoMovieResolvedBones {
  return still.map((bone) =>
    bone === undefined || /(Foot|Toes)$/.test(bone.bone)
      ? bone
      : { ...bone, worldPosition: AutoMovieEngineVector3.add(bone.worldPosition, { x: 0, y: 0, z: LEAN }) },
  );
}
