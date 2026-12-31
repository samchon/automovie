import assert from "node:assert/strict";
import { test } from "node:test";

import { isHumanCapture, matchHumanCaptures } from "./matchHumanCaptures.ts";

function fixture() {
  const width = 960;
  const height = 960;
  const metresPerPixel = 0.0019;
  const zoom = 2 / (width * metresPerPixel);
  const view = "0,0.84,3:0,0.84,0@ortho=0.0019";
  const camera = {
    view, projection: "orthographic", metresPerPixel, near: 1, far: 5, fovDeg: null,
    position: { x: 0, y: 0.84, z: 3 }, target: { x: 0, y: 0.84, z: 0 }, up: { x: 0, y: 1, z: 0 },
    projectionIdentity: {
      width, height, layers: 1,
      worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -0.84, -3, 1],
      viewToClip: [zoom, 0, 0, 0, 0, zoom, 0, 0, 0, 0, -0.5, 0, 0, 0, -1.5, 1],
    },
  };
  const row = {
    index: 0, time: { seconds: 0, frame: 0 }, view, pass: "mask", success: true,
    camera: JSON.stringify(camera), backend: "swiftshader", file: "front.png", fileSha256: "a".repeat(64),
    resolved: [], selection: { kind: "whole", parts: [] as string[] },
  };
  const record = {
    state: "complete", revision: "original", request: [["views", view], ["passes", "clay,normal,mask"]],
    subject: { name: "caio.shape", durationSeconds: 1 / 30, fps: 30, width, height },
    rows: [row], files: [row.file, "record.json"], section: { pose: "neutral", lights: ["fixed"] },
  };
  const before = { path: "first/record.json", record };
  const after = { path: "second/record.json", record: structuredClone(record) };
  after.record.revision = "new";
  after.record.rows[0]!.fileSha256 = "b".repeat(64);
  return { before, after, row, camera };
}

test("adult semantic masks keep native provenance and report unobserved regions separately", () => {
  const { before, after } = fixture();
  assert.ok(isHumanCapture(before.record));
  assert.ok(!isHumanCapture({ subject: { name: "car" } }));
  const result = matchHumanCaptures(before, after);
  assert.deepEqual(result.missing, []);
  assert.equal(result.pairs.length, 1);
  const pair = result.pairs[0]!;
  assert.equal(pair.before.record, before.path);
  assert.equal(pair.after.file, "front.png");
  assert.notEqual(pair.before.sha256, pair.after.sha256);
  assert.equal(pair.before.inspection.direction, "front");
  assert.equal(pair.before.inspection.metresPerPixel, 0.0019);
  assert.ok(pair.before.regions.length && pair.before.regions.every((r) => r.box === null && r.missing.length));
  assert.ok(!result.uncovered.includes("whole/front"));
  for (const gap of ["whole/right", "whole/back", "head/belowFront", "twist", "bend", "lit surface"])
    assert.ok(result.uncovered.includes(gap));
});

test("a matching file alone cannot substitute for camera, raster, lighting, pass, pose or visibility", () => {
  for (const change of [
    ({ after }: ReturnType<typeof fixture>) => { after.record.section.pose = "twist"; },
    ({ after }: ReturnType<typeof fixture>) => { after.record.section.lights = ["changed"]; },
    ({ row }: ReturnType<typeof fixture>) => { row.pass = "normal"; },
    ({ row }: ReturnType<typeof fixture>) => { row.backend = "different"; },
    ({ row }: ReturnType<typeof fixture>) => { row.time.frame = 1; },
    ({ row }: ReturnType<typeof fixture>) => { row.selection.parts.push("torso"); },
    ({ row }: ReturnType<typeof fixture>) => { row.success = false; },
    ({ row, camera }: ReturnType<typeof fixture>) => { row.camera = JSON.stringify({ ...camera, metresPerPixel: 0.002 }); },
    ({ row, camera }: ReturnType<typeof fixture>) => {
      camera.projectionIdentity.worldToView[12] = 1e-9;
      row.camera = JSON.stringify(camera);
    },
    ({ after }: ReturnType<typeof fixture>) => { after.record.subject.width = 480; },
  ]) {
    const data = fixture();
    change(data);
    const result = matchHumanCaptures(data.before, data.after);
    assert.deepEqual(result.pairs, []);
    assert.ok(result.missing.length);
  }
});

test("an unsupported subject or subset cannot acquire adult whole-body provenance by repetition", () => {
  for (const name of ["shape", "other.shape", "caio.shape.head"]) {
    const { before } = fixture();
    before.record.subject.name = name;
    assert.equal(isHumanCapture(before.record), true);
    assert.deepEqual(matchHumanCaptures(before, before).pairs, []);
  }
  const { before } = fixture();
  before.record.request.push(["hide", "hand"]);
  assert.deepEqual(matchHumanCaptures(before, before).pairs, []);
});
