import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { initialFrames } from "./initialFrames";
import { placeAthlete } from "./placeAthlete";

test("the standing athlete carries the trunk over four level skin patches", () => {
  const body = placeAthlete("a", "f-average", "feet");
  const { rig } = body;
  assert.equal(rig.type, "rig");
  const frame = initialFrames(body);
  const scale = 1629.4 / 1695;
  assert.deepEqual(rig.materials, [{ id: "skin", friction: 0.62 }]);
  const trunk = rig.links.find(({ id }) => id === "trunk");
  assert.ok(trunk?.mass);
  assert.equal(trunk.mass.mass, 62);
  assert.ok(vclose(trunk.mass.centre, { x: 0, y: 0.2 * scale, z: 0 }, 1e-12));
  assert.ok(vclose(frame("trunk").position, { x: 0, y: 0.895 * scale, z: 0 }, 1e-12));
  for (const [side, x] of [["left", 0.09], ["right", -0.09]] as const)
    for (const [part, z, width] of [["Heel", -0.04, 0.025], ["ToePads", 0.14, 0.04]] as const) {
      const name = side + part;
      const site: IAutoMovieRigSite | undefined = rig.sites?.find(({ id }) => id === name);
      assert.ok(site?.surface.type === "patch");
      assert.equal(site.material, "skin");
      assert.deepEqual(site.surface.outline, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
        ([dx, dz]) => ({ x: dx! * width * scale, z: dz! * 0.02 * scale }),
      ));
      const { position, rotation } = frame(name);
      assert.ok(vclose(position, { x: x * scale, y: 0, z: z * scale }, 1e-12), JSON.stringify({ name, position }));
      const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
      assert.ok(vclose(normal, { x: 0, y: -1, z: 0 }, 1e-12), name);
    }
});
