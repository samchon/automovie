import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionFloor } from "../../../templates/locomotion/floor/AutoMovieMotionFloor";
import { ORIGIN } from "../../statement/ORIGIN";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";
import { initialFrames } from "./initialFrames";
import { placeAthlete } from "./placeAthlete";
import { rotatedBy } from "./rotatedBy";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

describe("Floor poses of the staged athlete", () => {
  test.each(["f-small", "f-average", "m-large"] as const)("the seat and lower back bear together during a roll for %s", (size) => {
    const body = placeAthlete("actor", size, "floor", "rounded");
    const read = (degrees: number, height: number) => initialFrames({ ...body, start: {
      in: { type: "world" }, place: { position: { ...ORIGIN, y: height }, rotation: rotatedBy("x", degrees) },
    } });
    const rest = read(0, 0);
    const seat = rest("seat").position;
    const back = rest("lowerBack").position;
    // The chord between the two fixed sites must be horizontal.
    const roll = -AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(back.y - seat.y, seat.z - back.z));
    const radial = AutoMovieGeometryQuaternion.rotateVector(rest("seat").rotation, { ...ORIGIN, y: 1 });
    const radius = AutoMovieGeometryMath.hypot(seat.y, seat.z);
    assertNear(distanceOf(radial, { x: 0, y: seat.y / radius, z: seat.z / radius }), 0, "out from the hip", 1e-10);
    for (const tilt of [0, -13, -45, roll]) {
      const pose = read(tilt, -read(tilt, 0)("seat").position.y);
      for (const part of ["seat", "lowerBack"]) {
        const { position, rotation } = pose(part);
        if (part === "lowerBack" && tilt !== roll) {
          assert.ok(position.y > 0.001);
          continue;
        }
        assertNear(position.y, 0, part, 0.001);
        const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
        assert.ok(-normal.y >= AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(50)), `${part} normal at ${tilt}: ${normal.y}`);
      }
    }
  });

  test.each(["f-small", "f-average", "m-large"] as const)("the back can come down without sliding the seat or lifting a heel for %s", (size) => {
    const body = placeAthlete("actor", size, "floor", "rounded");
    const { rig } = body;
    assert.ok(rig.type === "rig");
    const standing = initialFrames(body);
    const rest = initialFrames({ ...body, start: {
      in: { type: "world" }, place: { position: ORIGIN, rotation: rotatedBy("x", 0) },
    } });
    const leg = distanceOf(rest(null).position, rest("leftSole").position);
    const seat = rest("seat").position;
    const back = rest("lowerBack").position;
    const roll = -AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(back.y - seat.y, seat.z - back.z));
    const seated = -34;
    const offset = (pitch: number) => AutoMovieGeometryQuaternion.rotateVector(rotatedBy("x", pitch), seat);
    // Share the fore-and-aft motion of the hips equally about their stated position.
    const aim = AutoMovieMotionFloor.FORM.seat * leg;
    const anchor = aim + (offset(seated).z + offset(roll).z) / 2;
    const ankle = standing("leftFoot").position;
    const span = rest("leftUpperLeg").position.y - rest("leftFoot").position.y;
    for (const [pitch, waist, lean, sites] of [
      [seated, 21, -13, ["seat"]],
      [roll, -45 - roll, -45, ["seat", "lowerBack"]],
      [roll, -13, -90, ["seat", "lowerBack", "upperBack", "headBack"]],
    ] as const) {
      const shift = offset(pitch);
      const position = { x: 0, y: -shift.y, z: anchor - shift.z };
      assertNear(position.z, aim, "hips over the seat", 0.043 * leg);
      // The two equal leg segments make an isosceles triangle with the planted ankle.
      const y = position.y - ankle.y, z = ankle.z - position.z;
      const half = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(AutoMovieGeometryMath.hypot(y, z) / span));
      const slope = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(z, y));
      const values = [
        { of: "waist", axis: "flexion", value: waist },
        { of: "chest", axis: "flexion", value: lean - pitch - waist },
        ...["left", "right"].flatMap((side) => [
          { of: side + "UpperLeg", axis: "flexion", value: slope + half + pitch },
          { of: side + "LowerLeg", axis: "flexion", value: 2 * half },
          { of: side + "Foot", axis: "flexion", value: half - slope },
        ]),
      ];
      checkFlexion(rig, values);
      const pose = initialFrames({ ...body, start: {
        in: { type: "world" }, place: { position, rotation: rotatedBy("x", pitch) }, values,
      } });
      assertNear(pose("seat").position.z, anchor, "seat stays planted", 0.001);
      assertNear(AutoMovieGeometryQuaternion.angle(pose("chest").rotation, rotatedBy("x", lean)), 0, "chest lean", 1e-6);
      for (const site of sites) assertNear(pose(site).position.y, 0, site, 0.001);
      for (const part of FEET)
        assertNear(distanceOf(pose(part).position, standing(part).position), 0, part, 0.001);
    }
  });

  test("the prone handover admits a straight knee with both toe pads flat at their declared places", () => {
    const sites = ["abdomen", "leftToePads", "rightToePads", "sternum"];
    for (const size of ["f-small", "f-average", "m-large"] as const) {
      const body = placeAthlete("actor", size, "floor");
      const { rig } = body;
      assert.ok(rig.type === "rig");
      const standing = initialFrames(body);
      const rest = initialFrames({ ...body, start: {
        in: { type: "world" }, place: { position: ORIGIN, rotation: rotatedBy("x", 0) },
      } });
      const leg = distanceOf(rest(null).position, rest("leftSole").position);
      const height = rest("abdomen").position.z;
      const ankle = rest("leftFoot").position;
      const toes = rest("leftToes").position;
      // Pitch the foot 70 degrees, with the toes bent back to horizontal.
      // The ankle must clear the ground by the vertical projection of the foot.
      const pitch = 70;
      const drop = (ankle.y - toes.y) * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(pitch)) +
        (toes.z - ankle.z) * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(pitch));
      const lift = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.asin((drop - height) / (rest("leftUpperLeg").position.y - ankle.y)));
      const sweep = (angle: number, z: number) => {
        const values = ["left", "right"].flatMap(side => [
          { of: side + "UpperLeg", axis: "flexion", value: -angle },
          { of: side + "LowerLeg", axis: "flexion", value: 0 },
          { of: side + "Foot", axis: "flexion", value: 90 + angle - pitch },
          { of: side + "Toes", axis: "flexion", value: pitch },
        ]);
        checkFlexion(rig, values);
        return initialFrames({ ...body, start: {
          in: { type: "world" }, place: { position: { x: 0, y: height, z }, rotation: rotatedBy("x", 90) }, values,
        } });
      };
      // A horizontal straight leg at the same foot pitch drives the pads through the floor.
      assert.ok(sweep(0, 0)("leftToePads").position.y < -0.001);
      const target = standing("leftToePads").position.z - 0.92 * leg;
      const placed = sweep(lift, target - sweep(lift, 0)("leftToePads").position.z);
      for (const site of sites) {
        const { position, rotation } = placed(site);
        assertNear(position.y, 0, site, 0.001);
        assertNear(AutoMovieGeometryQuaternion.rotateVector(rotation, { ...ORIGIN, y: 1 }).y, -1, site, 1e-10);
        if (site.endsWith("ToePads")) {
          const from = standing(site).position;
          assertNear(position.x, from.x, site, 0.001);
          assertNear(position.z, from.z - 0.92 * leg, site, 0.001);
        }
      }
    }
  });
});

/** A sweep accepts any angle, so check the rig's limits independently. */
function checkFlexion(rig: IAutoMovieRig, values: readonly { of: string; value: number }[]): void {
  for (const { of, value } of values) {
    const motion = rig.joints?.find(({ id }) => id === of)?.motion;
    assert.ok(motion?.type === "axes");
    const range = motion.axes.find(({ id }) => id === "flexion")?.range;
    assert.ok(range && range.least <= value && value <= range.most, `${of} at ${value} degrees`);
  }
}
