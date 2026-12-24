import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

describe("AutoMovieMotionHumanFrame", () => {
  test("relativePoint maps screenplay targets to root-relative frame targets", (): void => {
    const actor = "ana";
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "person", subject: "ana", region: "chin" }),
      { type: "site", site: "chin" },
    );
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "person", subject: "ben", region: "chin" }),
      { type: "site", entity: "ben", site: "chin" },
    );
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "prop", subject: "cup", point: "rim" }),
      { type: "site", entity: "cup", site: "rim" },
    );
    const at = { x: 0.5, y: 1, z: -0.25 };
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "point", at, frame: "world" }),
      { type: "world", transform: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    );
    const performer = AutoMovieMotionHumanFrame.relativePoint(actor, {
      kind: "point",
      at,
      frame: "performer",
    });
    assert.equal(performer.type, "offset");
    if (performer.type === "offset") {
      assert.deepEqual(performer.of, { type: "root" });
      assert.deepEqual(performer.transform.position, at);
    }
    const proportional = AutoMovieMotionHumanFrame.relativePoint(actor, {
      kind: "point",
      at,
      frame: "stature",
    });
    assert.equal(proportional.type, "proportional");
    if (proportional.type === "proportional") {
      assert.deepEqual(proportional.of, { type: "root" });
      assert.equal(proportional.x?.shares?.stature, at.x);
      assert.equal(proportional.y?.shares?.stature, at.y);
      assert.equal(proportional.z?.shares?.stature, at.z);
    }
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "none" }),
      { type: "place", name: "ahead" },
    );
  });

  test("surfacePatch carries the caller's surface placement and of frame", (): void => {
    const of = { type: "site", site: "top" } as const;
    const placement = { type: "offset" as const, up: 0.02, out: 0.01 };
    const patch = AutoMovieMotionHumanFrame.surfacePatch({ of, placement });
    assert.equal(patch.type, "surfacePatch");
    assert.deepEqual(patch.of, of);
    assert.deepEqual(patch.placement, placement);
    assert.notEqual(AutoMovieMotionHumanFrame.surfacePatch({ of, placement }), patch);
  });

  test("of retains the actual normal and the shadow opponent's height and range", () => {
    const point = {
      kind: "point", at: { x: 0, y: 0.6, z: 0.2 },
      frame: "stature", normal: { x: 0, y: 1, z: 0 },
    } as const;
    const target = AutoMovieMotionHumanFrame.relativePoint("actor", point);
    assert.equal(target.type, "surfacePatch");
    if (target.type === "surfacePatch") assert.deepEqual(target.of, point);
    const shadow = { kind: "none", line: "high", range: 0.8 } as const;
    assert.deepEqual(AutoMovieMotionHumanFrame.of({ target: shadow }), {
      type: "surfacePatch", of: shadow, placement: { type: "offset", up: 0, out: 0 },
    });
    assert.deepEqual(AutoMovieMotionHumanFrame.of({ target: point, facing: "entry" }), {
      type: "between", a: target, b: target, axes: "root",
    });
    // Asked for from outside, a person's region names its owner, whoever performs.
    for (const [subject, region] of [["ana", "chin"], ["ben", "sternum"]] as const)
      assert.deepEqual(AutoMovieMotionHumanFrame.of({ target: { kind: "person", subject, region } }), {
        type: "site", entity: subject, site: region,
      });
    assert.deepEqual(AutoMovieMotionHumanFrame.of({ target: { kind: "self", region: "chin" } }), { type: "site", site: "chin" });
    const plain = { kind: "point", at: { x: 1, y: 1.6, z: 0 }, frame: "world" } as const;
    assert.deepEqual(AutoMovieMotionHumanFrame.of({ target: plain }), {
      type: "world", transform: { position: plain.at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
  });
});
