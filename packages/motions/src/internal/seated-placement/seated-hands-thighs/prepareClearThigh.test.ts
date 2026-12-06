import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareClearThigh } from "./prepareClearThigh";

describe("prepareClearThigh", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const bones = motionActionContext.prepareDisplay(body)(entry.posture).bones;
  const clear = prepareClearThigh(body, "right");
  const thigh = bones[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  const knee = bones[AutoMovieEngineBoneIndex.rightLowerLeg]!;
  const mid = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(thigh.worldPosition, knee.worldPosition),
    0.5,
  );
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns a point directly on the thigh axis or already clear unchanged", () => {
    assert.equal(clear(entry.posture, bones, mid, identity), mid);
    const far: IAutoMovieVector3 = { x: mid.x, y: mid.y, z: mid.z + 0.5 };
    const out = clear(entry.posture, bones, far, identity);
    assert.ok(AutoMovieEngineVector3.distance(out, far) < 1e-12);
  });

  test("pushes an interior point radially outward past the thigh collider", () => {
    const inside: IAutoMovieVector3 = { x: mid.x, y: mid.y, z: mid.z + 0.01 };
    const out = clear(entry.posture, bones, inside, identity);
    // Outward radial direction is +Z, so x and y stay constant while z moves past the thigh radius.
    assert.ok(Math.abs(out.x - inside.x) < 1e-9);
    assert.ok(out.z > inside.z + 0.02, `out.z=${out.z}, inside.z=${inside.z}`);
  });
});
