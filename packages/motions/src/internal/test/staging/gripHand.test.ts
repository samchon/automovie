import type { IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../statement/ORIGIN";
import { gripBall as ball } from "./gripBall";
import { RADII, RANGE_END, TOUCHES, gripHand as hand, thumbGeometry } from "./gripHand";
import { rotatedBy } from "./rotatedBy";

test.each(RADII)("thumb pad contact and range endpoints conflict on the large hand at %d m", (radius) => {
  const scale = 1.1;
  const { rig } = hand(scale);
  assert.ok(rig.type === "rig");
  const palm = rig.sites!.find(({ id }) => id === "rightPalm")!.on;
  assert.ok(palm.type === "link" && palm.id === "rightHand");
  // Palm +Y points along hand +X. A ball carried one radius above
  // this site has centre (r, -40, -30) relative to the thumb base.
  assert.deepEqual(palm.frame.position, { x: 0, y: -0.07 * scale, z: 0 });
  assert.deepEqual(palm.frame.rotation, { x: 0.5, y: 0.5, z: -0.5, w: 0.5 });
  const sphere = ball(radius).rig;
  assert.ok(sphere.type === "rig");
  const centre = sphere.sites!.find(({ id }) => id === "middle")!.on;
  assert.ok(centre.type === "link" && centre.id === "ball");
  assert.deepEqual(centre.frame.position, ORIGIN);
  const hull = sphere.links.find(({ id }) => id === centre.id)!.solids[0]!;
  assert.ok(hull.kind === "sphere");
  assert.equal(hull.radius, radius);
  assert.deepEqual(hull.transform.position, centre.frame.position);
  const joints = rig.joints!.filter(({ id }) => id.startsWith("rightThumb"));
  for (const { frame } of joints)
    assert.deepEqual(frame.rotation, rotatedBy("y", 0));
  assert.deepEqual(joints.map(({ id, parent, frame }) => [id, parent, frame.position]), [
    ["rightThumbMetacarpal", "rightHand", { x: 0, y: -0.03 * scale, z: 0.03 * scale }],
    ["rightThumbProximal", "rightThumbMetacarpal", { x: 0, y: 0, z: 0.045 * scale }],
    ["rightThumbDistal", "rightThumbProximal", { x: 0, y: 0, z: 0.028 * scale }],
  ]);
  const turn = { x: 0, y: 1, z: 0 };
  assert.deepEqual(joints.flatMap(({ motion }) => {
    assert.ok(motion.type === "axes");
    return motion.axes.map(({ id, direction, range }) => [id, direction, range?.least, range?.most]);
  }), [["flexion", turn, 0, 60], ["abduction", { x: 1, y: 0, z: 0 }, -30, 30],
    ["flexion", turn, 0, 80], ["flexion", turn, 0, 80]]);
  for (const [name, offset] of [["rightThumbProximal", 0.014], ["rightThumbDistal", 0.01]] as const) {
    const pads: IAutoMovieRigLink["solids"] = rig.links.find(({ id }) => id === name)!.solids;
    assert.equal(pads.length, 1);
    const pad: IAutoMovieRigLink["solids"][number] = pads[0]!;
    assert.ok(pad.kind === "sphere");
    assert.equal(pad.radius, 0.008 * scale);
    assert.deepEqual(pad.transform.position, { x: 0, y: 0, z: offset * scale });
  }
  const { b, c, squared, sin, cos, square, q, r } = thumbGeometry(scale, radius);
  // Proximal distance decreases with each angle throughout these ranges.
  // For M, 45 cos(A) B dominates 14 times the transverse component.
  // For A, 40 cos(A) dominates 30 |sin(A)|. For P, C < 45 and B > 0.
  const contact = square(q + TOUCHES * 1000 / scale);
  const minimum = squared(60, 30, 80);
  // From the proximal pad the distal pad is u = 14 + 10 cos(D)
  // ahead and v = 10 sin(D) across. At the angles below the centre
  // is ahead by at least f and its across component is positive.
  // Thus dDistal² <= dProximal² - u (2f - u) + v².
  const intrudes = (upper: number, minB: number, minC: number, p: number) => {
    const f = minB * sin(p) + (minC - 45) * cos(p) - 14;
    assert.ok(2 * f > 24);
    assert.ok(upper - (14 + 10 * cos(80)) * (2 * f - 24) + 100 < square(q));
  };
  if (minimum <= contact) {
    assert.ok(squared(50, 30, 80) > contact && squared(60, 30, 60) > contact);
    // At contact M > 50 and P > 60. Bound C from the distance
    // at P = 80, with B bounded by the length of its projection.
    const minC = (square(r) + 2500 + 2221 + 1260 * cos(80) -
      28 * Math.sqrt(square(r) + 900) * sin(80) - contact) / (2 * (45 + 14 * cos(80)));
    intrudes(contact, Math.min(b(50), b(60)), minC, 60);
  }
  // The alternative to contact requires all three upper endpoints.
  const m = 60 - RANGE_END;
  const a = 30 - RANGE_END;
  const p = 80 - RANGE_END;
  intrudes(squared(m, a, p), Math.min(b(m), b(60)), c(m, a), p);
});
