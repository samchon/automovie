import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanPlacedGrid } from "./prepareHumanPlacedGrid";

describe("prepareHumanPlacedGrid", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;

  test("translates the grid point with root translation and rotates it 90 degrees with yaw", () => {
    const place = prepareHumanPlacedGrid(body, "right", {
      height: "chest",
      distance: "near",
      lateral: "centre",
    });
    const origin = place(entry);
    const shifted = place({
      ...entry,
      root: { x: entry.root.x + 2, y: entry.root.y, z: entry.root.z - 1 },
    });
    assert.ok(Math.abs(shifted.x - (origin.x + 2)) < 1e-12);
    assert.ok(Math.abs(shifted.y - origin.y) < 1e-12);
    assert.ok(Math.abs(shifted.z - (origin.z - 1)) < 1e-12);

    // Turning +90 deg about +Y rotates forward (+Z) onto +X around the standing root.
    const turned = place({ ...entry, yaw: 90 });
    const dx0: number = origin.x - entry.root.x;
    const dz0: number = origin.z - entry.root.z;
    assert.ok(Math.abs((turned.x - entry.root.x) - dz0) < 1e-9);
    assert.ok(Math.abs((turned.z - entry.root.z) - -dx0) < 1e-9);
    assert.ok(Math.abs(turned.y - origin.y) < 1e-9);
  });
});
