import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanFrameReader } from "./prepareHumanFrameReader";
import { resolveRelativeHumanReferencePoint } from "./resolveRelativeHumanReferencePoint";

describe("resolveRelativeHumanReferencePoint", async () => {
  const base = await humanFixtureBody("m-average");
  const context = motionActionContext(
    { ...base, measure: { ...base.measure, stature: 2 } },
    {},
    { subject: "ana" },
  );
  test("reads the acting performer's own region on the actor, another's on that performer", () => {
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "person", subject: "ana", region: "chin" }), { type: "site", site: "chin" });
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "self", region: "nose" }), { type: "site", site: "nose" });
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "person", subject: "ben", region: "chin" }), {
      type: "site",
      entity: "ben",
      site: "chin",
    });
  });

  test("reads a prop's named point on the prop", () => {
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "prop", subject: "cup", point: "rim" }), {
      type: "site",
      entity: "cup",
      site: "rim",
    });
  });

  test("fixes a world point, and offsets a performer or stature point from the root", () => {
    const at = { x: 0.5, y: 1, z: -0.25 };
    const { x, y, z } = context.entry.posture.root;
    for (const [frame, expected] of [
      ["world", at],
      ["performer", { x: x + 0.5, y: y + 1, z: z - 0.25 }],
      ["stature", { x: x + 1, y: y + 2, z: z - 0.5 }],
    ] as const) {
      const { position } = requireMotionValue(
        prepareHumanFrameReader(
          context,
          resolveRelativeHumanReferencePoint(context, { kind: "point", at, frame }),
        )().at(0),
      );
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(position[axis] - expected[axis]) < 1e-12);
    }
  });

  test("falls back to the place ahead for no target", () => {
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "none" }), { type: "place", name: "ahead" });
  });
});
