import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { resolveRelativeHumanReferencePoint } from "./resolveRelativeHumanReferencePoint";

const identity = { x: 0, y: 0, z: 0, w: 1 };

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
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "point", at, frame: "world" }), {
      type: "world",
      transform: { position: at, rotation: identity },
    });
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "point", at, frame: "performer" }), {
      type: "offset",
      of: { type: "root" },
      transform: { position: at, rotation: identity },
    });
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "point", at, frame: "stature" }), {
      type: "offset",
      of: { type: "root" },
      transform: { position: { x: 1, y: 2, z: -0.5 }, rotation: identity },
    });
  });

  test("falls back to the place ahead for no target", () => {
    assert.deepEqual(resolveRelativeHumanReferencePoint(context, { kind: "none" }), { type: "place", name: "ahead" });
  });
});
