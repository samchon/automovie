import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareStrikingLegSeed } from "./prepareStrikingLegSeed";

describe("prepareStrikingLegSeed", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("clones ankle and rotation, computes the knee bend, and binds forefoot contact only when bearing", () => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.1, y: 0.08, z: 0.2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const bearing = prepareStrikingLegSeed(body, "left", foot, true);
    foot.ankle.x = 99;
    assert.equal(bearing.point.x, 0.1);
    assert.equal(bearing.planted, true);
    assert.ok(bearing.contact !== undefined);
    assert.ok(Math.abs(bearing.bend.y - (0.08 + body.measure.shank)) < 1e-12);

    const lifted = prepareStrikingLegSeed(
      body,
      "left",
      { ankle: { x: 0.1, y: 0.08, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      false,
    );
    assert.equal(lifted.planted, false);
    assert.equal(lifted.contact, undefined);
  });
});
