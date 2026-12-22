import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPortrait as Portrait } from "./AutoMovieMotionHumanPortrait";

const WINDOW = { start: "start", reached: "posed", leave: "leave", end: "end" } as const;
const LENS = { type: "root", entity: "camera" } as const;

test("the hips go over the bearing foot and the spine bends the same way", () => {
  for (const [over, azimuth, bend] of [["left", 90, -6], ["right", -90, 6]] as const) {
    const [hips, spine] = Portrait.contrapposto({ ...WINDOW, over, share: 0.5, line: 6 });
    assert.ok(hips?.type === "trunkLean" && spine?.type === "add");
    assert.deepEqual(hips.props.toward, { type: "heading", azimuth });
    assert.deepEqual(hips.props.shift, { shares: { hipHalfWidth: 0.5 } });
    assert.equal(hips.props.angle, undefined);
    assert.deepEqual(spine.props.angles.spine, [0, bend, 0]);
  }
});

test("the chest is turned from the line to the lens, not from where the body faces", () => {
  const { props } = Portrait.turn({ ...WINDOW, lens: LENS, degrees: 40 });
  assert.equal(props.share, "hips");
  assert.ok(props.by.type === "target" && props.by.target.type === "proportional");
  const { of } = props.by.target;
  assert.ok(of.type === "proportional");
  assert.equal(of.toward, LENS);
  assert.equal(of.yaw, 40);
});

test("the face is on the lens with the chin and the tilt that are asked for", () => {
  assert.deepEqual(Portrait.face({ ...WINDOW, lens: LENS }).map(({ type }) => type), ["lookAt"]);
  const [look, chin, tilt] = Portrait.face({ ...WINDOW, lens: LENS, chin: 5, tilt: { toward: "right", degrees: 10 } });
  assert.ok(look?.type === "lookAt" && chin?.type === "add" && tilt?.type === "lookTilt");
  assert.equal(look.props.target, LENS);
  assert.equal(look.props.end, "leave");
  assert.deepEqual(chin.props.angles.head, [5, 0, 0]);
  assert.deepEqual([tilt.props.toward, tilt.props.roll], ["right", 10]);
});

test("one arm is let out, and a pose that is kept has no way back", () => {
  const passing = Portrait.daylight({ ...WINDOW, side: "right", degrees: 12 });
  assert.deepEqual(passing.props.angles, { rightUpperArm: [0, 12, 0] });
  assert.deepEqual(passing.props.fall, { start: "leave", end: "end" });
  const kept = Portrait.daylight({ ...WINDOW, leave: "end", side: "left", degrees: 12 });
  assert.equal(kept.props.fall, undefined);
});
