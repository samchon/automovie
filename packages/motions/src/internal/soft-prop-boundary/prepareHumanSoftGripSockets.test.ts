import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSoftGripSockets } from "./prepareHumanSoftGripSockets";

describe("prepareHumanSoftGripSockets", async () => {
  const { state } = await standingPerformanceState();
  const body = state.people[0]!.performer.body;
  const socketPoint = body.surfaces.sockets.gripRight.point;

  test("binds each gripping hand once and transforms the grip socket by the hand bone frame at step k", () => {
    let boneReads: number = 0;
    const h: number = Math.SQRT1_2;
    // Quarter turn about +Y carries (x, y, z) -> (z, y, -x).
    const quarter = { x: 0, y: h, z: 0, w: h };
    const sockets = prepareHumanSoftGripSockets(
      state,
      () => {
        ++boneReads;
        return (k: number): IAutoMovieResolvedBones => {
          const bones: IAutoMovieResolvedBone[] = [];
          bones[AutoMovieEngineBoneIndex.rightHand] = {
            bone: "rightHand",
            localRotation: quarter,
            worldRotation: quarter,
            worldPosition: { x: k, y: 1, z: 2 },
          };
          return bones;
        };
      },
      [
        { subject: "actor", side: "right", start: 0, end: 1, offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        { subject: "actor", side: "right", start: 1, end: 2, offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      ],
    );
    // Repeated grip windows for the same (subject, side) bind the bone reader only once.
    assert.equal(boneReads, 1);
    const at = sockets("actor", "right");
    const p = at(3);
    assert.ok(Math.abs(p.x - (3 + socketPoint.z)) < 1e-12);
    assert.ok(Math.abs(p.y - (1 + socketPoint.y)) < 1e-12);
    assert.ok(Math.abs(p.z - (2 - socketPoint.x)) < 1e-12);
    // Sampling performs no further binding.
    assert.equal(boneReads, 1);
  });
});
