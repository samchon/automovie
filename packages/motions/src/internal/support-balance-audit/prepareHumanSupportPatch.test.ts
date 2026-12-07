import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import { prepareHumanSupportPatchPoint } from "../seeded-variation/prepareHumanSupportPatchPoint";
import { prepareHumanSupportPatch } from "./prepareHumanSupportPatch";

describe("prepareHumanSupportPatch", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const bones = preparePoseBones(body)(prepareResolveHumanPosture(body)(posture).pose);

  test("returns the planted sole bearing outline for an unregioned ground foot contact", () => {
    const read = prepareHumanSupportPatch(body, {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    });
    assert.deepEqual(read(bones), prepareReadHumanFoot(body)(bones).base(["left"]));
  });

  test("transforms material patch points by the dynamic support transform when present", () => {
    const read = prepareHumanSupportPatch(body, {
      part: "leftHand",
      kind: "bear",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: "bench" },
      material: {
        bone: "leftHand",
        point: { x: 0, y: 0.5, z: 0 },
        patch: [
          { x: -0.1, y: 0.5, z: 0 },
          { x: 0.1, y: 0.5, z: 0 },
        ],
        normal: { x: 0, y: 1, z: 0 },
        clearance: 0,
      },
    });
    const moved = read(bones, {
      position: { x: 2, y: 0, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.deepEqual(moved, [
      { x: 1.9, y: 0.5, z: 3 },
      { x: 2.1, y: 0.5, z: 3 },
    ]);
  });

  test("falls back to the single touching surface point when no support transform is supplied", () => {
    const contact = {
      part: "rightHand" as const,
      kind: "bear" as const,
      start: 0,
      end: 1,
      support: { kind: "ground" as const },
    };
    const read = prepareHumanSupportPatch(body, contact);
    const points = read(bones);
    assert.equal(points.length, 1);
    assert.deepEqual(points[0], prepareHumanSupportPatchPoint(body, contact)(bones));
  });
});
