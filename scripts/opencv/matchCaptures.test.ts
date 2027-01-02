import assert from "node:assert/strict";
import { test } from "node:test";

import { matchCaptures } from "./matchCaptures.ts";

const subject = { name: "fixture", durationSeconds: 1, fps: 24, width: 8, height: 4 };
const projectionIdentity = {
  width: 8, height: 4, layers: 1,
  worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -5, 1],
  viewToClip: [0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.25, 0, 0, 0, -1.25, 1],
};
const camera = {
  view: "front", projection: "orthographic", position: { x: 0, y: 0, z: 5 },
  target: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 },
  fovDeg: null, metresPerPixel: 0.5, near: 1, far: 9, projectionIdentity,
};
const first = {
  name: "front", index: 0, view: "front", pass: "mask", success: true,
  file: "front.png", fileSha256: "1".repeat(64), hash: "first",
  time: { seconds: 0, frame: 0 }, backend: "webgl", camera: JSON.stringify(camera),
  selection: { kind: "whole", parts: [] }, resolved: null, repeat: null,
  sheet: "sheet.png", row: 0, column: 0, label: null,
};
const last = {
  ...first, index: 1, name: "later", file: "later.png", fileSha256: "2".repeat(64),
  column: 1, time: { seconds: 0.5, frame: 12 },
};
const earlier = {
  state: "complete", subject, revision: "a".repeat(40),
  request: [["subject", "fixture"], ["passes", "mask"], ["views", "front"], ["out", "old"]],
  files: ["front.png", "later.png", "sheet.png"], rows: [first],
};
const before = { path: "old/record.json", record: earlier };
const after = { path: "new/record.json", record: { ...earlier, revision: "b".repeat(40) } };

test("matches resolved cameras and clocks across renaming, reordering and revision changes", () => {
  const repeated = {
    ...first, index: 1, view: "fixed", file: "redrawn.png", fileSha256: "3".repeat(64),
    camera: JSON.stringify({ ...camera, view: "fixed" }),
  };
  const late = { ...last, index: 0, file: "end.png", fileSha256: "4".repeat(64) };
  const result = matchCaptures(
    { ...before, record: { ...earlier, rows: [first, last] } },
    { ...after, record: {
      ...after.record, rows: [late, repeated], files: ["end.png", "redrawn.png", "sheet.png"],
      request: [["subject", "fixture"], ["passes", "mask"], ["views", "fixed"], ["out", "new"]],
    } },
  );
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.pairs.map(({ before: left, after: right }) => [
    left.index, left.file, left.sha256, right.index, right.file, right.sha256,
  ]), [
    [0, "front.png", "1".repeat(64), 1, "redrawn.png", "3".repeat(64)],
    [1, "later.png", "2".repeat(64), 0, "end.png", "4".repeat(64)],
  ]);
  const { before: old, after: current } = result.pairs[0]!;
  assert.deepEqual([old.record, old.revision, current.record, current.revision],
    ["old/record.json", "a".repeat(40), "new/record.json", "b".repeat(40)]);
  for (const still of [old, current])
    assert.deepEqual([still.pass, still.width, still.height, still.backend], ["mask", 8, 4, "webgl"]);
});

function unmatched(record: unknown, reason: RegExp): void {
  const result = matchCaptures(before, { ...after, record });
  assert.deepEqual(result.pairs, []);
  assert.ok(result.missing.some((message) => message.startsWith(after.path) &&
    reason.test(message.slice(after.path.length))),
    JSON.stringify(result.missing));
}

test("a changed camera matrix, raster or backend prevents a pixel comparison", () => {
  const shifted = [...projectionIdentity.worldToView];
  shifted[12] = 0.5;
  for (const projection of [
    { ...projectionIdentity, worldToView: shifted },
    { ...projectionIdentity, layers: 2 },
    { ...projectionIdentity, width: 16 },
  ]) {
    const row = { ...first, camera: JSON.stringify({ ...camera, projectionIdentity: projection }) };
    unmatched({ ...earlier, rows: [row], subject: { ...subject, width: projection.width } }, /match|earlier/);
  }
  unmatched({ ...earlier, subject: { ...subject, height: 8 } }, /camera|projection/);
  unmatched({ ...earlier, rows: [{ ...first, backend: "webgpu" }] }, /match|earlier/);
  for (const backend of [null, "", "unknown", "unavailable"])
    unmatched({ ...earlier, rows: [{ ...first, backend }] }, /backend/);
  for (const value of [null, "{", JSON.stringify({ ...camera, projectionIdentity: undefined }),
    JSON.stringify({ ...camera, projectionIdentity: { ...projectionIdentity, worldToView: [1] } })])
    unmatched({ ...earlier, rows: [{ ...first, camera: value }] }, /camera|projection/);
});

test("changed inputs stay unmatched even when the still name and pixel hash agree", () => {
  for (const record of [
    { ...earlier, subject: { ...subject, name: "different" } },
    { ...earlier, request: [...earlier.request, ["hide", "fixture/plate"]] },
    { ...earlier, rows: [{ ...first, time: last.time }] },
    { ...earlier, rows: [{ ...first, stage: "assembled" }] },
    { ...earlier, rows: [{ ...first, selection: { kind: "alone", unit: "plate", parts: ["plate"] } }] },
    { ...earlier, rows: [{ ...first, resolved: [{ role: "parts", pattern: "*", paths: ["plate"], count: 1 }] }] },
  ]) unmatched(record, /match|earlier/);
  const model = { parts: [], pose: "rest", lighting: "day" };
  const input = (pose: string, lighting: string) => ({
    ...earlier, rows: [{ ...first, inspection: { scope: "fixture", model: { ...model, pose, lighting } } }],
  });
  for (const [pose, lighting] of [["turned", "day"], ["rest", "night"]] as const) {
    const result = matchCaptures({ ...before, record: input("rest", "day") },
      { ...after, record: input(pose, lighting) });
    assert.deepEqual(result.pairs, []);
    assert.ok(result.missing.length > 0);
  }
});

test("missing, untrusted and failed cells produce findings without a measurement pair", () => {
  for (const record of [null, { ...earlier, state: "running" }, { ...earlier, revision: "" },
    { ...earlier, subject: undefined }, { ...earlier, request: null }])
    unmatched(record, /complete capture record/);
  unmatched({ ...earlier, subject: { ...subject, width: 0 } }, /raster/);
  unmatched({ ...earlier, rows: [] }, /mask/);
  unmatched({ ...earlier, rows: [{ ...first, pass: "normal" }] }, /mask/);
  unmatched({ ...earlier, rows: [{ ...first, success: false, cause: "missing attachment" }] }, /missing attachment/);
  unmatched({ ...earlier, files: [] }, /PNG/);
  unmatched({ ...earlier, rows: [{ ...first, fileSha256: "bad" }] }, /SHA-256/);
  unmatched({ ...earlier, rows: [{ ...first, file: "../front.png" }], files: ["../front.png"] }, /PNG/);
});

test("ambiguous mask identities and repeated file claims are never resolved by array order", () => {
  for (const other of [
    { ...first, index: 1, file: "later.png", fileSha256: last.fileSha256 },
    { ...last, file: "front.png" },
  ]) for (const rows of [[first, other], [other, first]]) {
    const ambiguous = { ...earlier, rows };
    unmatched(ambiguous, /unique|match|earlier/);
    const result = matchCaptures({ ...before, record: ambiguous }, after);
    assert.deepEqual(result.pairs, []);
    assert.ok(result.missing.some((message) => message.includes(before.path)));
  }
});

test("a failed second mask preserves the independent pair and records the missing clock", () => {
  const result = matchCaptures(
    { ...before, record: { ...earlier, rows: [first, last] } },
    { ...after, record: { ...after.record, rows: [first, { ...last, success: false, cause: "draw failed" }] } },
  );
  assert.deepEqual(result.pairs.map(({ before, after }) => [before.index, after.index]), [[0, 0]]);
  assert.equal(result.missing.length, 2);
  assert.match(result.missing[0]!, /new\/record\.json.*row 1.*draw failed/);
  assert.match(result.missing[1]!, /old\/record\.json.*row 1/);
});

test("round metadata can change while both clock coordinates and the camera remain exact", () => {
  const original = { ...before, record: { ...earlier, request: [...earlier.request, ["round", "a"]] } };
  const current = { ...after.record, request: [
    ...earlier.request, ["round", "b"], ["compare", "a"], ["tolerance", "0.0005"],
  ] };
  const result = matchCaptures(original, { ...after, record: current });
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.pairs.map((pair) => [pair.before.record, pair.after.record]), [[before.path, after.path]]);
  assert.deepEqual(result.pairs.map((pair) => [pair.before.round, pair.after.round]), [["a", "b"]]);
  for (const time of [
    { seconds: 0, frame: null }, { seconds: 0, frame: 1 }, { seconds: Number.MIN_VALUE, frame: 0 },
  ]) {
    const changed = matchCaptures(original, { ...after, record: { ...current, rows: [{ ...first, time }] } });
    assert.deepEqual(changed.pairs, []);
    assert.equal(changed.missing.length, 2);
    assert.ok(changed.missing[0]!.startsWith(before.path));
    assert.ok(changed.missing[1]!.startsWith(after.path));
  }
  unmatched({ ...earlier, files: [...earlier.files, first.file] }, /unique recorded PNG/u);
  const turned = [...projectionIdentity.viewToClip];
  turned[0] = 0.5000000000000001;
  unmatched({ ...earlier, rows: [{ ...first, camera: JSON.stringify({
    ...camera, projectionIdentity: { ...projectionIdentity, viewToClip: turned },
  }) }] }, /earlier/u);
});

test("identical malformed projections cannot validate each other", () => {
  for (const field of ["worldToView", "viewToClip"]) {
    const invalid = JSON.stringify({ ...camera, projectionIdentity: { ...projectionIdentity, [field]: Array(16).fill(0) } });
    const record = { ...earlier, rows: [{ ...first, camera: invalid }] };
    const result = matchCaptures({ ...before, record }, { ...after, record });
    assert.deepEqual(result.pairs, []);
    assert.equal(result.missing.filter((message) => message.includes("projection")).length, 2);
  }
});

test("simultaneous views preserve exact pose collisions and reordered selections", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const rows = Array.from({ length: count }, (_, index) => ({
      ...first, index, file: index + ".png", time: { get seconds() { ++reads; return 0; }, frame: 0 },
      selection: { kind: "alone", unit: "unit" + index, parts: ["part"] },
    }));
    const files = rows.map((row) => row.file);
    const reversed = rows.map((row) => ({ ...row, time: { ...row.time },
      selection: { parts: ["part"], unit: row.selection.unit, kind: "alone" } })).reverse();
    reads = 0;
    const result = matchCaptures({ ...before, record: { ...earlier, files, rows } },
      { ...after, record: { ...earlier, files, rows: reversed } });
    assert.deepEqual(result.missing, []);
    assert.deepEqual(result.pairs.map((pair) => pair.after.index), rows.map((row) => row.index));
    assert.ok(reads <= 5 * count);
  }
  const rows = [first, { ...last, time: first.time }].map((row, pose) =>
    ({ ...row, inspection: { scope: "scene", model: { pose } } }));
  const result = matchCaptures({ ...before, record: { ...earlier, rows } },
    { ...after, record: { ...earlier, rows: [...rows].reverse() } });
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.pairs.map((pair) => pair.after.index), [0, 1]);
});

test("matching distinct clocks visits only their own candidates and preserves simultaneous views", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const rows = Array.from({ length: count }, (_, index) => ({
      ...first, index, file: index + ".png",
      time: { get seconds() { ++reads; return index / 24; }, frame: index },
    }));
    const files = rows.map(({ file }) => file);
    const reversed = rows.map((row) => ({ ...row, time: { ...row.time } })).reverse();
    reads = 0;
    const left = { ...before, record: { ...earlier, files, rows } };
    const right = { ...after, record: { ...after.record, files, rows: reversed } };
    const result = matchCaptures(left, right);
    assert.deepEqual(result.missing, []);
    assert.deepEqual(result.pairs.map((pair) => pair.after.index), rows.map(({ index }) => index));
    // Type, numeric range, stored clock and one exact comparison per row.
    assert.ok(reads <= 5 * count);
    reads = 0;
    for (const row of rows)
      assert.deepEqual(reversed.filter((candidate) => candidate.time.seconds === row.time.seconds)
        .map(({ index }) => index), [row.index]);
    assert.ok(reads > 5 * count);
  }
  const second = { ...last, time: first.time, selection: { kind: "alone", unit: "plate", parts: ["plate"] } };
  const result = matchCaptures({ ...before, record: { ...earlier, rows: [first, second] } },
    { ...after, record: { ...after.record, rows: [second, first] } });
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.pairs.map((pair) => pair.after.index), [0, 1]);
});
