import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../test/src/features/internal/auditStanceMotion";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanAuditBalanceMargin } from "./prepareHumanAuditBalanceMargin";

describe("prepareHumanAuditBalanceMargin", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance, both feet planted.
  const margin = (options: auditStanceMotion.IOptions): number =>
    prepareHumanAuditBalanceMargin(
      auditStanceMotion(body, { contacts: auditStanceMotion.plants(), ...options }),
      "a",
      body,
      body.massModel,
    )(0.5);
  const still: number = margin({});

  test("reads a still centre inside the feet, within half a foot", () => {
    assert.ok(still > 0 && still <= body.measure.footLength / 2);
  });

  test("reads a centre carried beyond the feet as negative", () => {
    assert.ok(margin({ pose: leaned(0.5) }) < 0);
  });

  test("leads the centre by its velocity", () => {
    assert.ok(margin({ shift: (t: number) => ({ x: 0, y: 0, z: t }) }) < still);
  });

  test("prepares the bones reader once and reads three instants per margin", () => {
    const motion: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body, {
      contacts: auditStanceMotion.plants(),
    });
    let prepared: number = 0;
    let reads: number = 0;
    const at = prepareHumanAuditBalanceMargin(
      {
        ...motion,
        bones: (subject: string) => {
          ++prepared;
          const bones = motion.bones(subject);
          return (t: number) => (++reads, bones(t));
        },
      },
      "a",
      body,
      body.massModel,
    );
    assert.deepEqual([prepared, reads], [1, 0]);
    // The instant and the central difference either side of it.
    for (const t of [0.5, 0.25, 0.5]) at(t);
    assert.deepEqual([prepared, reads], [1, 9]);
  });
});

/** Carry every bone but the feet and toes forward. */
function leaned(by: number): (still: IAutoMovieResolvedBones) => IAutoMovieResolvedBones {
  return (still) =>
    still.map((bone) =>
      bone === undefined || /(Foot|Toes)$/.test(bone.bone)
        ? bone
        : { ...bone, worldPosition: AutoMovieEngineVector3.add(bone.worldPosition, { x: 0, y: 0, z: by }) },
    );
}
