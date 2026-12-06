import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { humanResolveBend } from "./humanResolveBend";

describe("humanResolveBend", async () => {
  const body = await humanFixtureBody("m-average");
  const upperArm: number = body.measure.upperArm;

  test("scales named ARM preset shares by upperArm length and adds extra outward share", () => {
    const preset = AutoMovieMotionHumanBend.ARM.natural;
    const base = humanResolveBend(body, "natural");
    assert.deepEqual(base.shares, preset);
    assert.ok(Math.abs(base.metres.x - preset.out * upperArm) < 1e-12);
    assert.ok(Math.abs(base.metres.y - preset.up * upperArm) < 1e-12);
    assert.ok(Math.abs(base.metres.z - preset.forward * upperArm) < 1e-12);

    const wider = humanResolveBend(body, { out: 0.5, up: -0.25, forward: 0.2 }, 0.15);
    assert.ok(Math.abs(wider.shares.out - 0.65) < 1e-12);
    assert.ok(Math.abs(wider.metres.x - 0.65 * upperArm) < 1e-12);
    assert.ok(Math.abs(wider.metres.y - -0.25 * upperArm) < 1e-12);
    assert.ok(Math.abs(wider.metres.z - 0.2 * upperArm) < 1e-12);
  });
});
