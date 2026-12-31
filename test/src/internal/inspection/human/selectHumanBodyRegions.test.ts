import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanInspectionView } from "./IHumanInspectionView.ts";
import { selectHumanBodyRegions } from "./selectHumanBodyRegions.ts";

function point(name: string, x: number, y: number, visible = true) {
  return { x, y, visible, source: `boundary/point/${name}/0/7` };
}

function view(landmarks: IHumanInspectionView["landmarks"], region = "whole",
  direction: IHumanInspectionView["direction"] = "front"): IHumanInspectionView {
  return {
    subject: "caio.shape", view: "body", pass: "mask", pose: "neutral", region, direction,
    width: 110, height: 200, projectionKey: "front", metresPerPixel: 0.001, sha256: "0".repeat(64), landmarks,
  };
}

test("the front view includes each fitted knee separately and counts the last raster pixel", () => {
  const landmarks = {
    top: point("lowerThigh", 88, 111),
    centre: point("knee", 100, 129),
    edge: { ...point("knee", 109.4, 128), source: "knee/1/20" },
    pole: point("lowerPatella", 104, 153),
    insertion: point("tibialTuberosity", 90, 199),
    right: point("knee.right", 9, 131),
    occluded: point("lowerPatella.right", 7, 152, false),
    wrong: { ...point("lowerThigh.right", 8, 112), source: "sketch/point/lowerThigh.right/2/20" },
    clipped: point("tibialTuberosity.right", -1, 180),
  };
  const regions = selectHumanBodyRegions(view(landmarks)).filter(({ name }) => name === "knee");
  assert.deepEqual(regions, [
    { name: "knee", side: "left", box: [88, 111, 22, 89], missing: [] },
    { name: "knee", side: "right", box: null, missing: ["lowerThigh.right", "lowerPatella.right", "tibialTuberosity.right"] },
  ]);
  assert.deepEqual(selectHumanBodyRegions(view(landmarks, "left-knee", "left")), [regions[0]]);
  assert.deepEqual(selectHumanBodyRegions(view(landmarks, "knee", "right")), [regions[1]]);
  assert.deepEqual(selectHumanBodyRegions(view(landmarks, "head")), []);
});

test("both palm planes survive at the wrist even when finger webs have no visible evidence", () => {
  const landmarks = {
    a: point("wrist.right", 7, 53),
    b: point("palmWrist.right", 16, 52),
    c: point("knuckle.right", 17, 68),
    d: point("palm.right", 29, 54),
    e: point("palm", 89, 55),
    f: point("middle.web.right", NaN, 80),
  };
  const regions = selectHumanBodyRegions(view(landmarks, "hand", "rightOblique"));
  assert.deepEqual(regions.find(({ name }) => name === "palm"),
    { name: "palm", side: "right", box: [7, 52, 23, 17], missing: [] });
  const gaps = regions.find(({ name }) => name === "fingerGaps")!;
  assert.equal(gaps.box, null);
  assert.ok(gaps.missing.includes("middle.web.right"));
  assert.ok(regions.every(({ side }) => side === "right"));
});

test("finger gaps require the full dotted name and both sample indices", () => {
  const landmarks = {
    index: point("index.web.right", 10, 40),
    middle: { ...point("middle.web.right", 12, 45), source: "middle.web.right/15/28" },
    ring: point("ring.web.right", 18, 42),
    tip: point("middle.tip.right", 12, 20),
    malformed: point("index..web.right", 0, 0),
    extra: { ...point("ring.web.right", 30, 50), source: "ring.web.right/1/2/3" },
  };
  const regions = selectHumanBodyRegions(view(landmarks, "hand", "right"));
  assert.deepEqual(regions.find(({ name }) => name === "fingerGaps"),
    { name: "fingerGaps", side: "right", box: [10, 20, 9, 26], missing: [] });
});

test("a projected gap is a separate inspection region and a profile needs only the visible shoulder and hip", () => {
  const landmarks = {
    a: point("neck", 50, 19),
    b: point("shoulder", 80, 30),
    c: point("hip", 70, 90),
    d: point("hip.right", 28, 90),
    e: point("thigh", 68, 99),
    f: point("thigh.right", 30, 99),
    g: point("acromion", 85, 24),
    h: point("deltoid", 88, 28),
    i: point("axilla", 79, 36),
    j: point("upperArm", 91, 45),
  };
  const profile = selectHumanBodyRegions(view(landmarks, "figure", "left"));
  assert.deepEqual(profile.find(({ name }) => name === "trunk")?.box, [50, 19, 31, 72]);
  assert.deepEqual(profile.find(({ name }) => name === "shoulder")?.box, [79, 24, 10, 13]);
  assert.deepEqual(profile.find(({ name }) => name === "armTrunkGap")?.box, [79, 36, 13, 10]);
  assert.ok(!profile.some(({ name }) => name === "thighGap"));
  const back = selectHumanBodyRegions(view(landmarks, "body", "back"));
  assert.deepEqual(back.find(({ name }) => name === "thighGap")?.box, [28, 90, 43, 10]);
  assert.deepEqual(back.find(({ name }) => name === "trunk")?.missing, ["shoulder.right"]);
});
