import { nclose, qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareSupportContactForm } from "./prepareSupportContactForm";

describe("prepareSupportContactForm", async () => {
  const body = await humanFixtureBody("m-average");
  const forms = prepareSupportContactForm(body);
  const points = prepareSupportContactForm(body, false);
  const contact = (part: string, socket?: string): IAutoMovieMotionHumanSupport.IContact =>
    ({ part, kind: "bear", ...(socket === undefined ? {} : { socket }) }) as unknown as IAutoMovieMotionHumanSupport.IContact;

  test("bears a seat on the floor through the hips and the thighs, free in plan", () => {
    const seat = forms(contact("seat"))({ x: 0.2, y: 0, z: 0.1 });
    assert.ok(seat.bearing!.test("hips") && seat.bearing!.test("leftUpperLeg") && !seat.bearing!.test("spine"));
    assert.deepEqual(seat.target.axes, ["x", "z"]);
    assert.ok(vclose(seat.target.goal!, { x: 0.2, y: 0, z: 0.1 }));
  });

  test("aims a raised knee's region in all three axes, its normal down, and drops the normal for point observations", () => {
    const raised = { x: 0, y: 0.5, z: 0.3 };
    const knee = forms(contact("leftKnee"))(raised);
    assert.equal(knee.target.bone, body.surfaces.regions.kneeLeft.bone);
    assert.deepEqual(knee.target.axes, ["x", "y", "z"]);
    assert.ok(vclose(knee.target.normal!.world, { x: 0, y: -1, z: 0 }));
    assert.equal(points(contact("leftKnee"))(raised).target.normal, undefined);
  });

  test("constrains no axis of an unaimed contact", () => {
    assert.deepEqual(forms(contact("back"))(null).target.axes, []);
  });

  // A palm laid flat on a prop measures its bearing plane against the hand's
  // colliders once per body and hand. Every later contact of that geometry,
  // whatever its prop, turn or aim, reuses the plane, and aiming reads no body.
  test("prepares a flat palm's bearing plane once per hand and reads no body where it is aimed", () => {
    let surfaces: number = 0;
    let colliders: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      get surfaces(): IAutoMovieMotionHumanBody["surfaces"] {
        ++surfaces;
        return body.surfaces;
      },
      get colliders(): IAutoMovieMotionHumanBody["colliders"] {
        ++colliders;
        return body.colliders;
      },
    };
    const palms = prepareSupportContactForm(counted);
    const flat = (part: "leftHand" | "rightHand", subject: string): IAutoMovieMotionHumanSupport.IContact =>
      ({ part, kind: "bear", target: { kind: "prop", subject } }) as unknown as IAutoMovieMotionHumanSupport.IContact;
    const table = palms(flat("rightHand", "table"));
    assert.equal(colliders, 1);
    const fixed: number = surfaces;
    const first = table({ x: 0.1, y: 0.8, z: 0.3 });
    for (let i: number = 0; i < 100; ++i) {
      const at = { x: 0.1 + i * 0.001, y: 0.8, z: 0.3 };
      const form = table(at);
      assert.ok(vclose(form.target.goal!, at));
      assert.deepEqual(form.target.axes, ["x", "y", "z"]);
      assert.ok(vclose(form.target.point!, first.target.point!));
      assert.ok(vclose(form.target.normal!.world, { x: 0, y: -1, z: 0 }));
      assert.equal(form.bearing, undefined);
    }
    // Aimed at the floor, the palm bears there free in height.
    const floor = table({ x: 0.2, y: 0, z: 0.4 });
    assert.deepEqual(floor.target.axes, ["x", "z"]);
    assert.equal(floor.target.point, undefined);
    assert.ok(floor.bearing?.test("rightHand") === true && floor.bearing.test("leftHand") === false);
    // A second prop under the same palm reuses its plane.
    const desk = palms(flat("rightHand", "desk"))({ x: -0.2, y: 0.7, z: 0.1 });
    assert.ok(vclose(desk.target.goal!, { x: -0.2, y: 0.7, z: 0.1 }));
    assert.ok(vclose(desk.target.point!, first.target.point!));
    assert.equal(colliders, 1);
    assert.equal(surfaces, fixed);
    // The other hand has its own plane, measured once.
    const left = palms(flat("leftHand", "table"))({ x: 0.1, y: 0.8, z: 0.3 });
    assert.equal(left.target.bone, "leftHand");
    palms(flat("leftHand", "desk"));
    assert.equal(colliders, 2);
  });

  // A grip's stated turn and a foot's target normal belong to the contact:
  // contacts sharing a hand or foot geometry still take their own.
  test("takes each contact's own grip turn and foot normal while sharing its geometry", () => {
    const grip = (rotation: { x: number; y: number; z: number; w: number }): IAutoMovieMotionHumanSupport.IContact =>
      ({ part: "rightHand", kind: "grip", target: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 0.4 } }, rotation }) as unknown as IAutoMovieMotionHumanSupport.IContact;
    const half: number = Math.SQRT1_2;
    const turned = forms(grip({ x: 0, y: half, z: 0, w: half }))({ x: 0, y: 1, z: 0.4 });
    const level = forms(grip({ x: 0, y: 0, z: 0, w: 1 }))({ x: 0, y: 1, z: 0.4 });
    assert.ok(qclose(turned.target.rotation!, { x: 0, y: half, z: 0, w: half }));
    assert.ok(qclose(level.target.rotation!, { x: 0, y: 0, z: 0, w: 1 }));
    assert.ok(vclose(turned.target.point!, level.target.point!));
    const foot = (normal: { x: number; y: number; z: number }): IAutoMovieMotionHumanSupport.IContact =>
      ({ part: "leftFoot", kind: "bear", target: { kind: "point", frame: "world", at: { x: 0, y: 0.3, z: 0 }, normal } }) as unknown as IAutoMovieMotionHumanSupport.IContact;
    const up = forms(foot({ x: 0, y: 2, z: 0 }))({ x: 0, y: 0.3, z: 0 });
    const ramp = forms(foot({ x: 1, y: 1, z: 0 }))({ x: 0, y: 0.3, z: 0 });
    // The sole lies against the target, so it faces the normal's reverse.
    assert.ok(nclose(up.target.normal!.world.x, 0) && nclose(up.target.normal!.world.y, -1));
    assert.ok(nclose(ramp.target.normal!.world.x, -half) && nclose(ramp.target.normal!.world.y, -half));
    assert.ok(vclose(up.target.normal!.local, ramp.target.normal!.local));
  });

  test("a back bearing uses the upper trunk even when the seat also touches", () => {
    const back = forms(contact("back"))(null);
    assert.ok(back.bearing?.test("chest"));
    assert.ok(back.bearing?.test("upperChest"));
    assert.ok(!back.bearing?.test("hips"));
    assert.ok(!back.bearing?.test("leftUpperLeg"));
  });
});
