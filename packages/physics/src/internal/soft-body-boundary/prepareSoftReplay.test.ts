import type { IAutoMovieMotionIndexedCloth, IAutoMovieSoftBodyBoundarySample } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sewnSoftPanel } from "../test/engine/sewnSoftPanel";
import { bindSoftReplay } from "./bindSoftReplay";
import { prepareSoftReplay } from "./prepareSoftReplay";

test("a hand pin carries load until released and reads never visit the boundary again", () => {
  const domain: IAutoMovieMotionIndexedCloth = {
    ...sewnSoftPanel(), rims: { outer: 6 },
    anchors: [{ id: "pin", particle: 0, position: null,
      binding: { kind: "actor-bone", actor: "a", bone: "rightHand", offset: { x: 0, y: 0, z: 0 } } }],
  };
  let reads: number = 0;
  const boundaries: IAutoMovieSoftBodyBoundarySample[] = [0, 1, 2].map((step) => ({
    step, capsules: [], released: step === 2 ? [0] : [],
    get anchors() {
      ++reads;
      return step === 2 ? [] : [{ particle: 0, position: { x: -step / 8, y: 0.25, z: 0 } }];
    },
  }));
  const result: ReturnType<typeof prepareSoftReplay> = prepareSoftReplay(domain, boundaries);
  assert.ok(result.success);
  const count: number = reads;
  const reader = result.value;
  assert.equal(reader.load("a", "right", 0.5).x, 0);
  assert.ok(reader.load("a", "right", 0.25).x > 0);
  assert.equal(reader.load("a", "left", 0.25).x, 0);
  assert.equal(reader.rim("missing", 0), null);
  const rim = reader.rim("outer", 0)!;
  assert.equal(rim[0]!.z, 1);
  assert.equal(rim[1]!.z, 2);
  reader.positions(0.25).fill(9);
  assert.equal(reader.positions(0.25)[0], -0.125);
  const rebound = bindSoftReplay(domain, structuredClone(reader.history));
  assert.equal(rebound.positions(0.25)[0], -0.125);
  assert.equal(rebound.rim("outer", 0)![0]!.z, 1);
  assert.equal(rebound.load("a", "right", 0.25).x, reader.load("a", "right", 0.25).x);
  assert.equal(reads, count);
});

test("an invalid marker or an incomplete fixed clock publishes no partial cloth", () => {
  const initial = { step: 0, anchors: [], capsules: [] };
  assert.equal(prepareSoftReplay({ ...sewnSoftPanel(), rims: { outer: 24 } }, [initial]).success, false);
  assert.equal(prepareSoftReplay(sewnSoftPanel(), [initial, { ...initial, step: 2 }]).success, false);
});
