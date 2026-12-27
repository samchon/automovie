import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import { digest } from "./digest.ts";
import { markSessions } from "./markSessions.ts";
import { sessionTrace } from "./sessionTrace.ts";

function source(file: string): string {
  return readFileSync(resolve(__dirname, "../../../../..", file), "utf8").replaceAll("\r\n", "\n");
}

test("session accounting instruments the complete physical owner set before accepting any work", () => {
  const markers = markSessions();
  const files = new Set([...markers.sources(),
    "packages/geometry/src/internal/exact-polynomials/encloseCubicLevel.ts",
    "packages/physics/src/internal/clearance/sweptApart.ts",
    "packages/compiler/src/internal/records/shareLists.ts",
    "packages/kinematics/src/internal/motion-measuring/readCubicEvidence.ts",
  ]);
  for (const file of files) {
    const original = source(file);
    const marked = markers.instrument(file, original);
    assert.equal(marked.split("const ownerProbe = ").length, 2, file);
    assert.throws(() => markers.instrument(file, original), /Repeated session source/u);
  }
  const { sites } = markers.finish();
  assert.equal(sites["packages/compiler/src/internal/records/runRecord.ts"], 5);
  assert.equal(sites["packages/compiler/src/internal/records/shareLists.ts"], 9);
  assert.equal(sites["packages/kinematics/src/internal/motion-measuring/readCubicEvidence.ts"], 2);
  assert.equal(sites["packages/physics/src/internal/clearance/sweptApart.ts"], 4);
});

test("session accounting keeps both runRecord reuse paths inside their own exception boundaries", () => {
  const file = "packages/compiler/src/internal/records/runRecord.ts";
  const live = source(file);
  // 501d used a single line per observer. Exercise it in the complete owner, including the nested try.
  const compact = live.replace(/store\.observe\?\.\(\s*(workOf\(record, "reuse", place\.forest\.revision, place\.entry\)),?\s*\);/gu,
    "store.observe?.($1);");
  assert.equal(compact.split('store.observe?.(workOf(record, "reuse",').length, 3);
  for (const text of [live, compact, live.replaceAll("\n", "\r\n")]) {
    const marked = markSessions().instrument(file, text);
    const blocks = marked.split("catch (error)");
    assert.match(blocks[0]!, /try \{\s*ownerProbe\.publish\(\{ name: "store.restoreAttempts".*\n\s*saved = restoreAnswer/u);
    assert.match(blocks[0]!, /store.restoredHit.*store\.observe\?\.\(\s*workOf\(.*answer: saved.answer/u);
    assert.match(blocks[1]!, /if \(shared !== undefined\) \{\s*try \{\s*ownerProbe\.publish\(\{ name: "store.sharedHit".*store\.observe\?\.\(\s*workOf\(.*answer: shared/u);
    for (const block of blocks.slice(1, 3)) assert.match(block, /^\s*\{\s*discardIfEmpty\(\);\s*throw error;/u);
    assert.equal(marked.split("record.query.execute(").length, 2);
    assert.equal(marked.split('workOf({ ...record, key, version }, "execute"').length, 2);
    for (const site of ["if (saved) {", "if (shared !== undefined) {", "saved = restoreAnswer(",
      'workOf({ ...record, key }, "execute",', "return record.query.execute("]) {
      const absent = text.replace(site, "");
      assert.throws(() => markSessions().instrument(file, absent));
      assert.throws(() => markSessions().instrument(file, text + "\n" + text.slice(text.indexOf(site))));
    }
    assert.throws(() => markSessions().instrument(file,
      text.replace(/(if \(shared !== undefined\) \{\s*)try \{/u, "$1")), /sharedHit/u);
  }
});

test("session accounting distinguishes reused cubic extrema, uncovered pieces, differences and endpoint reads", () => {
  const path = "packages/kinematics/src/internal/motion-measuring/";
  const markers = markSessions();
  const marked = markers.instrument(path + "sourceCubics.ts", source(path + "sourceCubics.ts"));
  assert.match(marked, /known\?\.[^;]+\?\?\s*\(ownerProbe\.publish\(\{ name: "ranges.raw"/u);
  assert.match(marked, /return \(ownerProbe\.publish\(\{ name: "ranges.open".*curve\);/u);
  const hits = markers.instrument(path + "readCubicEvidence.ts", source(path + "readCubicEvidence.ts"));
  assert.match(hits, /return \(ownerProbe\.publish\(\{ name: "ranges.hit".*row\.raw\);/u);
  const finish = (work: Record<string, number>) => sessionTrace().finish({}, digest({}), {}, work);
  const calls = { "ranges.enclose": 3, "ranges.open": 1, "ranges.less": 5, "ranges.endpoint": 4 };
  finish({ ...calls, "ranges.raw": 2 });
  const reused = { ...calls, "ranges.lookup": 2, "ranges.raw": 1, "ranges.hit": 1 };
  finish(reused);
  finish({ ...reused, "ranges.boundOrders": 2, "ranges.boundRaw": 1, "ranges.hit": 2 });
  assert.throws(() => finish({ ...reused, "ranges.raw": 2 }), /enclosure/u);
  assert.throws(() => finish({ ...reused, "ranges.hit": 0 }), /enclosure/u);
  assert.throws(() => finish({ ...reused, "ranges.lookup": 0 }), /lookup/u);
});
