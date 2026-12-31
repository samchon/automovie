import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { describe, test } from "vitest";

import { LEVEL } from "../../statement/LEVEL";
import { assertNear } from "./assertNear";
import { checkVaried } from "./checkVaried";
import { distanceOf } from "./distanceOf";
import { initialFrames } from "./initialFrames";
import { placeRider } from "./placeRider";

describe("A rider at the bench", () => {
  test.each(["named", "beside"] as const)("the dismount starts with %s astride, holding on and both feet planted", (who) => {
    const pose = initialFrames(placeRider(who, "astride"));
    const seat = pose("seat").position;
    const sole = pose("rightSole").position;
    const at = (x: number, y: number, z: number) => checkVaried.placed(who, { x, y, z });
    const misses = {
      palm: distanceOf(pose("leftPalm").position, at(0.24, 0.96, 0.21)),
      seatHeight: Math.abs(seat.y - 0.74),
      offBench: Math.max(0, Math.abs(seat.x - at(0, 0, 0).x) - 0.04, Math.abs(seat.z + 0.05) - 0.06),
      offRest: Math.max(0, Math.abs(sole.x - at(-0.24, 0, 0).x) - 0.06, Math.abs(sole.z + 0.05) - 0.06),
      ground: Math.max(...["leftHeel", "leftToePads", "rightHeel", "rightToePads", "rightSole"].map((part) => Math.abs(pose(part).position.y))),
    };
    assertNear(Math.max(...Object.values(misses)), 0, () => JSON.stringify(misses), 0.001);
  });

  test.each(["standing", "astride"] as const)("the free foot hull follows the sole when %s", (stance) => {
    const body = placeRider("named", stance);
    const pose = initialFrames(body);
    const hull = body.rig.type === "rig" && body.rig.links.find(({ id }) => id === "rightFoot")?.solids[0];
    if (!hull || hull.kind !== "capsule") throw new Error("expected a capsule on the foot");
    const frame = AutoMovieGeometryRigidTransform.prepareCompose(pose("rightFoot"))(hull.transform);
    for (const y of [-hull.halfLength, hull.halfLength]) {
      const cap = AutoMovieGeometryRigidTransform.prepareCompose(frame)({ position: { x: 0, y, z: 0 }, rotation: LEVEL });
      assertNear(cap.position.y - hull.radius, pose("rightSole").position.y, "foot hull at the sole", 0.001);
    }
  });
});
