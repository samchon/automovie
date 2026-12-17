import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDirectPostureBones } from "../../body-kinematics/prepareDirectPostureBones";
import type { IHumanAuditPartnerPlaced } from "../../collider-audit/IHumanAuditPartnerPlaced";
import { measureHumanAuditPartnerPair } from "../../collider-audit/measureHumanAuditPartnerPair";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { preparePartnerOverlap } from "./preparePartnerOverlap";

test("two thin hand capsules can cross deeper than a probe can enter either one", (): void => {
  const source: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rotation = AutoMovieCoreQuaternion.identity();
  const radius: number = 1 / 128;
  const halfLength: number = 1 / 16;
  const shapes: IAutoMoviePhysicalShape[] = [{
    id: "finger", material: "rubber", kind: "capsule", radius, halfLength,
    transform: { position: origin, rotation },
  }];
  const body: IAutoMovieMotionHumanBody = {
    ...source,
    colliders: {
      bones: ["rightHand"],
      segments: [{ bone: "rightHand", offset: origin, rotation, shapes }],
    },
    tangle: {
      ...source.tangle,
      arms: { right: [true], left: [false] },
      parts: [{
        bone: "rightHand", shapes, probes: [origin], surface: 0, centre: origin,
        radius: radius + halfLength, extent: radius + halfLength, offset: 0,
      }],
    },
  };
  const posture: IAutoMovieMotionHumanPosture = {
    root: origin, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  };
  const bones = prepareDirectPostureBones(body, ["rightHand"])(posture);
  const hand = prepareHumanCollidersPlaced(body, ["rightHand"])(bones)[0]!.pose;
  const read = preparePartnerOverlap(body, "right", body.tangle);
  // Offset the perpendicular axes along their common normal in the hand frame.
  const normal = AutoMovieCoreQuaternion.rotateVector(hand.rotation, { x: 0, y: 0, z: 1 });
  const turn = AutoMovieCoreQuaternion.multiply(hand.rotation, {
    x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2,
  });
  function depth(offset: number, clearance: number): number {
    const position: IAutoMovieVector3 = {
      x: hand.position.x + offset * normal.x,
      y: hand.position.y + offset * normal.y,
      z: hand.position.z + offset * normal.z,
    };
    return read(0, posture, () => ({
      centres: [position],
      placed: [{ bone: "rightHand", shapes, pose: { position, rotation: turn } }],
    }), clearance)?.depth ?? 0;
  }
  // The centre lines are 1/256 m apart. Allow the round trip through
  // unit rotations and translations of metre-scale coordinates.
  assert.ok(Math.abs(depth(1 / 256, 0) - 3 / 256) < 32 * Number.EPSILON);
  assert.equal(depth(5 / 256, 0), 0);
  assert.ok(Math.abs(depth(5 / 256, 4 / 256) - 3 / 256) < 32 * Number.EPSILON);

  // The same perpendicular links in the final grid. A centre probe
  // alone can penetrate by only one radius minus the axis separation.
  function placed(subject: string, z: number): IHumanAuditPartnerPlaced {
    const position = { ...origin, z };
    const orientation = z === 0
      ? rotation
      : { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    return {
      person: { subject, body },
      model: body.tangle,
      frames: [{
        centres: [position],
        placed: [{ bone: "rightHand", shapes, pose: { position, rotation: orientation } }],
      }],
      travelled: [new Float64Array(1)],
    };
  }
  const first = placed("first", 0);
  for (const z of [1 / 256, 5 / 256]) {
    const result = measureHumanAuditPartnerPair(
      first, placed("second", z), [0], Uint8Array.of(1),
    );
    assert.ok(result.success);
    const expected: number = Math.max(0, 2 * radius - z);
    assert.ok(Math.abs(result.value.worst.value - expected) < 32 * Number.EPSILON);
    assert.equal(result.value.pairs.length, expected > 0 ? 2 : 0);
  }
});
