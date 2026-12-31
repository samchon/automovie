import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/**
 * A sphere goes past a second on a straight line, or at the end of an arm
 * that turns about Z. The centres are nearest when the moving one is on Y.
 * A separate rigid child holds each solid as it does in the motion reader.
 */
function passage(
  arm: number,
  gap: number,
  { scale = 1, sign = 1, across = 0, reverse = false, duration = 1, shift = 0, middle = 0.5, most = 2 } = {},
) {
  const radius = scale / 8;
  const link = (parent: number, y: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent, line: null,
    solids: [{
      kind: "sphere", id: "ball", material: "stone", radius,
      transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  });
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [
    { parent: -1, line: null, solids: [] },
    link(-1, 0),
    link(0, arm * scale * sign),
  ] });
  assert.ok(bodies.success);
  let poses = 0;
  const told = AutoMoviePhysicsClearanceProof.prove({
    bodies: bodies.value,
    pairs: [{ type: "apart", a: reverse ? 2 : 1, b: reverse ? 1 : 2, gap: 0 }],
    domain: [{ from: 0, to: duration }], slack: scale / 65536,
    resolution: Float64Array.of(duration / 65536), until: "each", most,
    place: (time, out) => {
      ++poses;
      const t = time[0]! / duration;
      const angle = arm ? Math.PI * (t - middle) : 0;
      const x = arm ? 0 : (t - middle) * scale * 4;
      const y = 4 * t * (1 - t) * shift * scale;
      out.set([x, y, across, 0, 0, AutoMovieGeometryMath.sin(angle / 2), AutoMovieGeometryMath.cos(angle / 2)]);
      out.set([0, sign * scale * (arm + 0.25 + gap), across, 0, 0, 0, 1], 7);
      out.copyWithin(14, 0, 7);
    },
    vary: (from, to, out) => {
      const part = (to[0]! - from[0]!) / duration;
      out.fill(0);
      out[0] = (arm ? 0 : 4 * scale * part) + 4 * Math.abs(shift) * scale * part;
      out[1] = arm ? Math.PI * part : 0;
    },
    bend: (_from, _to, out) => {
      out.fill(0);
      out[0] = (arm ? 0 : 4 * scale / duration) + 4 * Math.abs(shift) * scale / duration;
      out[1] = 8 * Math.abs(shift) * scale / (duration * duration);
      out[2] = arm ? Math.PI / duration : 0;
    },
  });
  assert.ok(told.success);
  return { answer: told.value[0]!, poses };
}

test("a tangent over a straight or circular sweep needs just the two ends", () => {
  for (const arm of [0, 0.5]) for (const scale of [1 / 16, 1, 16])
    for (const sign of [-1, 1]) for (const gap of [0, 1 / 1024]) {
      const { answer, poses } = passage(arm, gap, {
        scale, sign, duration: 1 / scale, across: 1099511627776, reverse: sign < 0,
      });
      assert.equal(answer.type, "clear", JSON.stringify({ arm, scale, sign, gap, answer }));
      assert.equal(poses, 2);
      assert.ok(answer.least >= 0 && answer.least <= gap * scale);
    }
});

test("a rounded shortfall on either side of tangency is never a better bound", () => {
  for (const gap of [-Number.EPSILON / 8, Number.EPSILON / 4]) {
    const { answer } = passage(0, gap);
    assert.ok(answer.least <= gap, JSON.stringify({ gap, answer }));
    if (gap < 0) assert.ok(answer.least < 0);
  }
});

test("a moving pivot and a curved slide both invalidate the separation of the ends", () => {
  for (const arm of [0, 0.5]) {
    const short = passage(arm, 0, { shift: 1 / 32 });
    assert.equal(short.answer.type, "undecided");
    assert.equal(short.poses, 2);
    const full = passage(arm, 0, { shift: 1 / 32, most: 10000 });
    assert.equal(full.answer.type, "below");
    assert.ok(full.answer.spans.some(({ worst }) => worst && worst.distance <= -1 / 32 + 1 / 65536));
  }
});
test("a crossing away from both ends and the middle is still found", () => {
  for (const arm of [0, 0.5]) {
    const { answer } = passage(arm, -1 / 64, { middle: 0.25, most: 10000 });
    assert.equal(answer.type, "below");
    assert.ok(answer.spans.some(({ worst }) => worst && worst.distance <= -1 / 64 + 1 / 65536));
  }
});
